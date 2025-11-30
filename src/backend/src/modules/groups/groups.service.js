import { pool } from '../../database/index.js';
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
    await pool.query("BEGIN");

    const insertGroup = `
      INSERT INTO groups (name, description, owner_id, is_public)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, description, owner_id, is_public, created_at
    `;
    const groupResult = await pool.query(insertGroup, [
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
    await pool.query(insertOwnerMember, [group.id, userId]);

    await pool.query("COMMIT");
    return res.status(201).json(group);
  } catch (error) {
    await pool.query("ROLLBACK");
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
    const groupResult = await pool.query(
      "SELECT id, is_public FROM groups WHERE id = $1",
      [groupId]
    );
    if (groupResult.rowCount === 0) {
      return res.status(404).json({ error: "Group not found" });
    }

    // Check if already a member
    const memberResult = await pool.query(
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
    const joined = await pool.query(insertMember, [groupId, userId]);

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
    const result = await pool.query(sql, [userId]);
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
    const groupResult = await pool.query(groupSql, [groupId]);

    if (groupResult.rowCount === 0) {
      return res.status(404).json({ error: "Group not found" });
    }

    const group = groupResult.rows[0];

    // Is the current user a member?
    let myRole = null;
    if (userId) {
      const roleResult = await pool.query(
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
    const result = await pool.query(sql, [groupId]);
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
    const roleResult = await pool.query(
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

    await pool.query(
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
    const memberResult = await pool.query(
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
    const result = await pool.query(sql, [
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

    const result = await pool.query(sql, params);
    return res.json(result.rows);
  } catch (error) {
    return handleError(res, error);
  }
}

export async function pingGroupService(req, res) {
  return res.json({ status: "Group service is operational." });
}