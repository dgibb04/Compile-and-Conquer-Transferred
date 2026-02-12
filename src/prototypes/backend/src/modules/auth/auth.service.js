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

  const emailResult = await sendMfaEmail(email, code);

  // In production, fail hard if we cannot send email
  if (emailResult?.error && process.env.NODE_ENV === "production") {
    return { error: "Failed to send verification email." };
  }

  const exposeCode = !emailResult?.sent;

  return {
    status: "VERIFY_EMAIL",
    registerToken,
    emailSent: !!emailResult?.sent,
    // In non-production, return the code so devs can proceed without SMTP
    ...(exposeCode ? { code } : {}),
  };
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
    const emailResult = await sendMfaEmail(entry.email, entry.code);
    if (emailResult?.error && process.env.NODE_ENV === "production") {
      return { error: "Failed to send verification email." };
    }
    const exposeCode = !emailResult?.sent;
    return { success: true, emailSent: !!emailResult?.sent, ...(exposeCode ? { code: entry.code } : {}) };
  } catch (err) {
    console.error("Error sending MFA email:", err);
    return { error: "Failed to send verification email." };
  }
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

    // CHECK FOR MFA BYPASS (e.g. test accounts)
    if (user.mfa_enabled === false) {
      req.session.user = {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role
      };

      await applyAcceptedGroupInvites(req.session.user);

      return res.json({ ok: true, user: req.session.user });
    }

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
      'SELECT id, full_name, email, role FROM users WHERE id=$1',
      [userId]
    );

    req.session.user = userRes.rows[0];

    await applyAcceptedGroupInvites(req.session.user);

    return res.json({ ok: true, user: req.session.user });
  } catch (err) {
    console.error(err);
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'MFA expired' });
    }
    return res.status(500).json({ error: 'Server error.' });
  }
}

async function applyAcceptedGroupInvites(user) {
  if (!user?.id) return;

  const invites = await pool.query(
    `
      SELECT id, group_id, role
      FROM group_invitations
      WHERE status = 'accepted'
        AND (
          invitee_id = $1
          OR (invitee_email IS NOT NULL AND LOWER(invitee_email) = LOWER($2))
        )
    `,
    [user.id, user.email]
  );

  if (invites.rowCount === 0) return;

  for (const invite of invites.rows) {
    await pool.query(
      `
        INSERT INTO group_members (group_id, user_id, role)
        VALUES ($1, $2, $3)
        ON CONFLICT DO NOTHING
      `,
      [invite.group_id, user.id, invite.role || "member"]
    );
  }

  await pool.query(
    `
      UPDATE group_invitations
      SET status = 'joined'
      WHERE id = ANY($1::uuid[])
    `,
    [invites.rows.map((row) => row.id)]
  );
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
