import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../../database/index.js';
import { sendMfaEmail } from '../../config/mailer.js';
import { validatePasswordPolicy } from '../../utils/passwordPolicy.js';
import { validateRegisterInput } from "./auth.validators.js";
import crypto from 'crypto';


//
// STEP 1 — REGISTER
//

// Temporary registration storage (replace with Redis in production)
export const tempRegistrations = new Map();

/**
 * STEP 1a: Begin registration
 */
export async function startRegistrationService(name, email, password) {
  // Basic input checks (existing)
  const basicError = validateRegisterInput({ name, email, password });
  if (basicError) return { error: basicError };

  // Password policy enforcement
  const pwErr = validatePasswordPolicy(password); // ✔ from your file
  if (pwErr) return { error: pwErr };

  // Do NOT reveal if user already exists
  const exists = await pool.query(
    "SELECT id FROM users WHERE email=$1",
    [email]
  );
  if (exists.rowCount > 0) {
  return { error: "An account with this email already exists." };
  }


  const registerToken = crypto.randomUUID();
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const passwordHash = await bcrypt.hash(password, 12);

  tempRegistrations.set(registerToken, {
    name,
    email,
    passwordHash,
    code,
    expiresAt: Date.now() + 30 * 60 * 1000 // 30 minutes
  });

  await sendMfaEmail(email, code);

  return { status: "VERIFY_EMAIL", registerToken };
}

/**
 * STEP 1b: Verify registration code
 */
export async function verifyRegistrationService(registerToken, code) {
  const record = tempRegistrations.get(registerToken);
  if (!record) return { error: "Invalid or expired token." };

  if (Date.now() > record.expiresAt)
    return { error: "Verification expired." };

  if (record.code !== code)
    return { error: "Incorrect verification code." };

  // Create user in database
  await pool.query(
    `INSERT INTO users (full_name, email, password_hash)
     VALUES ($1, $2, $3)`,
    [record.name, record.email, record.passwordHash]
  );

  tempRegistrations.delete(registerToken);

  return { success: true };
}

/**
 * STEP 1c: Resend registration verification code
 */
export async function resendRegisterCodeService(registerToken) {
  const entry = tempRegistrations.get(registerToken);
  if (!entry) return { error: "Invalid token." };

  // Optional rate limiting (adjust timing as needed)
  const now = Date.now();
  if (entry.lastSent && now - entry.lastSent < 10000) {
    return { error: "Please wait before retrying." };
  }

  entry.lastSent = now;

  try {
    await sendMfaEmail(entry.email, entry.code);
  } catch (err) {
    console.error("Error sending MFA email:", err);
    return { error: "Failed to send verification email." };
  }

  return { success: true };
}



//
// STEP 2 — LOGIN (send MFA code)
//
export async function login(req, res) {
  const { email, password } = req.body;

  try {
    const userRes = await pool.query(
      'SELECT * FROM users WHERE email=$1',
      [email]
    );

    if (userRes.rowCount === 0) return res.status(401).json({ error: 'Invalid credentials' });

    const user = userRes.rows[0];

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    // Generate MFA code
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const codeHash = await bcrypt.hash(code, 10);

    await pool.query(
      `INSERT INTO mfa_codes (user_id, code_hash, purpose, expires_at)
       VALUES ($1, $2, 'login', NOW() + INTERVAL '5 minutes')`,
      [user.id, codeHash]
    );

    await sendMfaEmail(user.email, code);

    const mfaToken = jwt.sign(
      { sub: user.id, purpose: 'mfa-login' },
      process.env.MFA_TOKEN_SECRET,
      { expiresIn: '10m' }
    );

    return res.json({ status: 'MFA_REQUIRED', mfaToken });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error.' });
  }
}

//
// STEP 3 — VERIFY MFA & START SESSION
//
export async function mfaVerify(req, res) {
  const { code, mfaToken } = req.body;

  try {
    const payload = jwt.verify(mfaToken, process.env.MFA_TOKEN_SECRET);
    const userId = payload.sub;

    const mfa = await pool.query(
      `SELECT * FROM mfa_codes
       WHERE user_id=$1
       AND consumed=FALSE
       AND expires_at > NOW()
       ORDER BY created_at DESC
       LIMIT 1`,
      [userId]
    );

    if (mfa.rowCount === 0) return res.status(401).json({ error: 'Code expired' });

    const record = mfa.rows[0];

    const valid = await bcrypt.compare(code, record.code_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid code' });

    await pool.query('UPDATE mfa_codes SET consumed=TRUE WHERE id=$1', [record.id]);

    const userRes = await pool.query(
      'SELECT id, full_name, email FROM users WHERE id=$1',
      [userId]
    );

    req.session.user = userRes.rows[0];

    return res.json({ ok: true, user: req.session.user });
  } catch (err) {
    console.error(err);
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'MFA expired' });
    }
    return res.status(500).json({ error: 'Server error.' });
  }
}


//
// RESEND LOGIN MFA CODE
//
export async function resendLoginMfaService(mfaToken) {
  let payload;
  try {
    payload = jwt.verify(mfaToken, process.env.MFA_TOKEN_SECRET);
  } catch (err) {
    return { error: "MFA token expired or invalid." };
  }

  const userId = payload.sub;

  // Get user email
  const userRes = await pool.query(
    "SELECT email FROM users WHERE id=$1",
    [userId]
  );
  if (userRes.rowCount === 0) {
    return { error: "User not found." };
  }

  const email = userRes.rows[0].email;

  // Rate limit by checking last sent code
  const recent = await pool.query(
  `SELECT created_at FROM mfa_codes
   WHERE user_id=$1
   AND purpose='login'
   ORDER BY created_at DESC
   LIMIT 1`,
  [userId]
);

if (recent.rowCount > 0) {
  const last = new Date(recent.rows[0].created_at).getTime();
  const delta = Date.now() - last;

  // If code was created by login attempt (< 2 seconds ago), ignore
  if (delta < 2000) {
    // allow resend immediately
  }
  // If code was created by resend (< 10 seconds), block
  else if (delta < 10000) {
    return { error: "Please wait before trying again." };
  }
}


  // Mark previous codes consumed so only one active at a time
  await pool.query(
    "UPDATE mfa_codes SET consumed=TRUE WHERE user_id=$1 AND purpose='login'",
    [userId]
  );

  // Generate NEW MFA code
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const codeHash = await bcrypt.hash(code, 10);

  // Insert new MFA record
  await pool.query(
    `INSERT INTO mfa_codes (user_id, code_hash, purpose, expires_at)
     VALUES ($1, $2, 'login', NOW() + INTERVAL '5 minutes')`,
    [userId, codeHash]
  );

  // Send new code
  await sendMfaEmail(email, code);

  return { success: true };
}

// CREATE GROUP
// POST /groups
export async function createGroup(req, res) {
  const userId = req.user?.id; // depends on your auth middleware
  const { name, description = null, is_public = true } = req.body || {};

  if (!userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  if (!name || typeof name !== "string") {
    return res.status(400).json({ error: "Group name is required" });
  }

  try {
    await db.query("BEGIN");

    const insertGroup = `
      INSERT INTO groups (name, description, owner_id, is_public)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, description, owner_id, is_public, created_at
    `;
    const groupResult = await db.query(insertGroup, [
      name.trim(),
      description,
      userId,
      is_public,
    ]);
    const group = groupResult.rows[0];

    const insertOwnerMember = `
      INSERT INTO group_members (group_id, user_id, role)
      VALUES ($1, $2, 'owner')
    `;
    await db.query(insertOwnerMember, [group.id, userId]);

    await db.query("COMMIT");
    return res.status(201).json(group);
  } catch (error) {
    await db.query("ROLLBACK");
    return handleError(res, error);
  }
}

// JOIN GROUP
// POST /groups/:groupId/join
export async function joinGroup(req, res) {
  const userId = req.user?.id;
  const groupId = req.params.groupId || req.body?.groupId;

  if (!userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  if (!groupId) {
    return res.status(400).json({ error: "groupId is required" });
  }

  try {
    // Check group exists and is joinable
    const groupResult = await db.query(
      "SELECT id, is_public FROM groups WHERE id = $1",
      [groupId]
    );
    if (groupResult.rowCount === 0) {
      return res.status(404).json({ error: "Group not found" });
    }

    // Check if already a member
    const memberResult = await db.query(
      "SELECT 1 FROM group_members WHERE group_id = $1 AND user_id = $2",
      [groupId, userId]
    );
    if (memberResult.rowCount > 0) {
      return res.status(409).json({ error: "Already a member" });
    }

    // Join as member
    const insertMember = `
      INSERT INTO group_members (group_id, user_id, role)
      VALUES ($1, $2, 'member')
      RETURNING group_id, user_id, role, joined_at
    `;
    const joined = await db.query(insertMember, [groupId, userId]);

    return res.status(201).json(joined.rows[0]);
  } catch (error) {
    return handleError(res, error);
  }
}

// LIST GROUPS CURRENT USER IS IN
// GET /groups
export async function listGroups(req, res) {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  try {
    const sql = `
      SELECT
        g.id,
        g.name,
        g.description,
        g.owner_id,
        g.is_public,
        g.created_at,
        gm.role AS my_role
      FROM groups g
      JOIN group_members gm ON gm.group_id = g.id
      WHERE gm.user_id = $1
      ORDER BY g.created_at DESC
    `;
    const result = await db.query(sql, [userId]);
    return res.json(result.rows);
  } catch (error) {
    return handleError(res, error);
  }
}

// GET GROUP DETAILS
// GET /groups/:groupId
export async function getGroupDetails(req, res) {
  const userId = req.user?.id;
  const groupId = req.params.groupId;

  if (!groupId) {
    return res.status(400).json({ error: "groupId is required" });
  }

  try {
    const groupSql = `
      SELECT
        g.id,
        g.name,
        g.description,
        g.owner_id,
        g.is_public,
        g.created_at,
        COUNT(gm.user_id)::int AS member_count
      FROM groups g
      LEFT JOIN group_members gm ON gm.group_id = g.id
      WHERE g.id = $1
      GROUP BY g.id
    `;
    const groupResult = await db.query(groupSql, [groupId]);

    if (groupResult.rowCount === 0) {
      return res.status(404).json({ error: "Group not found" });
    }

    const group = groupResult.rows[0];

    // Is the current user a member?
    let myRole = null;
    if (userId) {
      const roleResult = await db.query(
        "SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2",
        [groupId, userId]
      );
      if (roleResult.rowCount > 0) {
        myRole = roleResult.rows[0].role;
      }
    }

    return res.json({ ...group, my_role: myRole });
  } catch (error) {
    return handleError(res, error);
  }
}

// LIST MEMBERS OF A GROUP
// GET /groups/:groupId/members
export async function listGroupMembers(req, res) {
  const groupId = req.params.groupId;

  if (!groupId) {
    return res.status(400).json({ error: "groupId is required" });
  }

  try {
    const sql = `
      SELECT
        u.id,
        u.username,
        u.email,
        gm.role,
        gm.joined_at
      FROM group_members gm
      JOIN users u ON u.id = gm.user_id
      WHERE gm.group_id = $1
      ORDER BY
        CASE gm.role
          WHEN 'owner' THEN 0
          WHEN 'admin' THEN 1
          ELSE 2
        END,
        gm.joined_at
    `;
    const result = await db.query(sql, [groupId]);
    return res.json(result.rows);
  } catch (error) {
    return handleError(res, error);
  }
}

// LEAVE GROUP
// POST /groups/:groupId/leave
export async function leaveGroup(req, res) {
  const userId = req.user?.id;
  const groupId = req.params.groupId || req.body?.groupId;

  if (!userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  if (!groupId) {
    return res.status(400).json({ error: "groupId is required" });
  }

  try {
    // Check role (to prevent orphaning group if owner leaves)
    const roleResult = await db.query(
      "SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2",
      [groupId, userId]
    );
    if (roleResult.rowCount === 0) {
      return res.status(404).json({ error: "Not a member of this group" });
    }

    const role = roleResult.rows[0].role;
    if (role === "owner") {
      // You can choose a different policy here
      return res
        .status(400)
        .json({ error: "Owner cannot leave the group without transferring ownership" });
    }

    await db.query(
      "DELETE FROM group_members WHERE group_id = $1 AND user_id = $2",
      [groupId, userId]
    );

    return res.json({ success: true });
  } catch (error) {
    return handleError(res, error);
  }
}

// INVITE TO GROUP
// POST /groups/:groupId/invite
export async function inviteToGroup(req, res) {
  const inviterId = req.user?.id;
  const groupId = req.params.groupId || req.body?.groupId;
  const { inviteeId = null, inviteeEmail = null } = req.body || {};

  if (!inviterId) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  if (!groupId) {
    return res.status(400).json({ error: "groupId is required" });
  }
  if (!inviteeId && !inviteeEmail) {
    return res
      .status(400)
      .json({ error: "inviteeId or inviteeEmail is required" });
  }

  try {
    // Check inviter is a member
    const memberResult = await db.query(
      "SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2",
      [groupId, inviterId]
    );
    if (memberResult.rowCount === 0) {
      return res
        .status(403)
        .json({ error: "Only group members can send invitations" });
    }

    const token = crypto.randomUUID();

    const sql = `
      INSERT INTO group_invitations (
        group_id,
        inviter_id,
        invitee_id,
        invitee_email,
        status,
        token
      )
      VALUES ($1, $2, $3, $4, 'pending', $5)
      RETURNING id, group_id, inviter_id, invitee_id, invitee_email, status, token, created_at
    `;
    const result = await db.query(sql, [
      groupId,
      inviterId,
      inviteeId,
      inviteeEmail,
      token,
    ]);

    // You can also trigger email sending here

    return res.status(201).json(result.rows[0]);
  } catch (error) {
    return handleError(res, error);
  }
}

// DISCOVER GROUPS
// GET /groups/discover?search=...
export async function discoverGroups(req, res) {
  const userId = req.user?.id;
  const { search } = req.query || {};

  if (!userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  try {
    const params = [userId];
    let idx = 2;

    let sql = `
      SELECT
        g.id,
        g.name,
        g.description,
        g.owner_id,
        g.is_public,
        g.created_at
      FROM groups g
      WHERE g.is_public = TRUE
        AND g.id NOT IN (
          SELECT group_id FROM group_members WHERE user_id = $1
        )
    `;

    if (search && search.trim() !== "") {
      sql += ` AND g.name ILIKE $${idx}`;
      params.push(`%${search.trim()}%`);
      idx += 1;
    }

    sql += " ORDER BY g.created_at DESC LIMIT 50";

    const result = await db.query(sql, params);
    return res.json(result.rows);
  } catch (error) {
    return handleError(res, error);
  }
}

export async function pingGroupService(req, res) {
  return res.json({ status: "Group service is operational." });
}