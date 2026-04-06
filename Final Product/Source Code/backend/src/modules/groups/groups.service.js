/**
 * @fileoverview Group Management and Collaboration Service
 *
 * Handles group creation, membership, invitations, permissions, and file sharing.
 * Supports role-based access control (Owner, Instructor, TA, Student).
 *
 * Key Features:
 * - Group creation with privacy settings (private/public)
 * - User invitations via email with secure tokens
 * - Role-based permissions enforcement
 * - Automatic group join from accepted invitations
 * - Group file associations and sharing
 * - Member management (add, remove, role change)
 * - Group ownership transfer
 *
 * Permission Model:
 * - Owner: Full control, can delete group, transfer ownership
 * - Instructor/TA: Can manage files, members, invite users
 * - Student: Can view files and members only
 *
 * Database Transactions:
 * - Group creation uses transaction for atomicity
 * - Member operations are immediate (single query)
 * - Permission checks happen before mutations
 *
 * @module groups.service
 */

import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { pool } from '../../database/index.js';
import { sendGroupInviteEmail } from '../../config/mailer.js';
import {
  resolveGroupPermission,
  resolveGroupPermissions,
  getDefaultRolePermissions,
} from './groupPermissions.js';

/**
 * Handle errors with consistent error response format.
 * @param {Object} res - Express response object
 * @param {Error} error - Error object to handle
 * @returns {Object} JSON response with error message
 * @private
 */
function handleError(res, error) {
  console.error("Groups service error:", error);
  return res.status(500).json({ error: "Group service failed" });
}

function getSessionUser(req) {
  return req.session?.user || req.user || null;
}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function isUuid(value) {
  return typeof value === "string" && uuidPattern.test(value);
}

async function resolveUserIdFromIdentifier(identifier) {
  if (!identifier) return null;
  if (isUuid(identifier)) return identifier;
  const result = await pool.query(
    "SELECT id FROM users WHERE LOWER(email) = LOWER($1)",
    [identifier]
  );
  return result.rows[0]?.id || null;
}

function getFrontendOrigin() {
  const originList = (process.env.FRONTEND_ORIGINS || process.env.FRONTEND_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  return originList[0] || "http://localhost:5173";
}

async function applyAcceptedInvites(userId, email) {
  if (!userId) return;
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
    [userId, email || ""]
  );

  if (invites.rowCount === 0) return;

  for (const invite of invites.rows) {
    await pool.query(
      `
        INSERT INTO group_members (group_id, user_id, role)
        VALUES ($1, $2, $3)
        ON CONFLICT DO NOTHING
      `,
      [invite.group_id, userId, invite.role || "member"]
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

const GROUP_ROLES = ["member", "student", "ta", "instructor", "admin"];

function isRoleAllowed(role) {
  return GROUP_ROLES.includes(role);
}

async function requireGroupRole(groupId, userId, roles) {
  const result = await pool.query(
    "SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2",
    [groupId, userId]
  );
  if (result.rowCount === 0) return { ok: false, error: "Not a member of this group" };
  const role = result.rows[0].role;
  if (!roles.includes(role)) {
    return { ok: false, error: "Insufficient group permissions" };
  }
  return { ok: true, role };
}
// CREATE GROUP
// POST /groups
export async function createGroup(req, res) {
  const userId = getSessionUser(req)?.id;
  const { name, description = null, is_public = true, password = "" } = req.body || {};

  if (!userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  if (!name || typeof name !== "string") {
    return res.status(400).json({ error: "Group name is required" });
  }

  try {
    const exists = await pool.query(
      "SELECT 1 FROM groups WHERE owner_id = $1 AND LOWER(name) = LOWER($2)",
      [userId, name.trim()]
    );
    if (exists.rowCount > 0) {
      return res.status(409).json({ error: "You already have a group with this name." });
    }

    await pool.query("BEGIN");
    const passwordHash = password ? await bcrypt.hash(password, 10) : null;
    const publicFlag = password ? false : is_public;

    const insertGroup = `
      INSERT INTO groups (name, description, owner_id, is_public, password_hash)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, name, description, owner_id, is_public, created_at,
        (password_hash IS NOT NULL) AS password_protected
    `;
    const groupResult = await pool.query(insertGroup, [
      name.trim(),
      description,
      userId,
      publicFlag,
      passwordHash,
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
  const userId = getSessionUser(req)?.id;
  const groupId = req.params.groupId || req.body?.groupId;
  const groupName = req.body?.groupName;
  const password = req.body?.password || "";

  if (!userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  if (!groupId && !groupName) {
    return res.status(400).json({ error: "groupId or groupName is required" });
  }

  try {
    // Check group exists and is joinable
    const lookupValue = groupName || groupId;
    const groupResult = groupId && isUuid(groupId)
      ? await pool.query(
          "SELECT id, name, is_public, password_hash FROM groups WHERE id = $1",
          [groupId]
        )
      : await pool.query(
          "SELECT id, name, is_public, password_hash FROM groups WHERE LOWER(name) = LOWER($1) LIMIT 1",
          [lookupValue]
        );

    if (groupResult.rowCount === 0) {
      return res.status(404).json({ error: "Group not found" });
    }
    const group = groupResult.rows[0];

    // Check if already a member
    const memberResult = await pool.query(
      "SELECT 1 FROM group_members WHERE group_id = $1 AND user_id = $2",
      [group.id, userId]
    );
    if (memberResult.rowCount > 0) {
      return res.status(409).json({ error: "Already a member" });
    }

    if (group.password_hash) {
      if (!password) {
        return res.status(403).json({ error: "Password required" });
      }
      const valid = await bcrypt.compare(password, group.password_hash);
      if (!valid) {
        return res.status(403).json({ error: "Invalid password" });
      }
    }

    // Join as member
    const insertMember = `
      INSERT INTO group_members (group_id, user_id, role)
      VALUES ($1, $2, 'member')
      RETURNING group_id, user_id, role, joined_at
    `;
    const joined = await pool.query(insertMember, [group.id, userId]);

    return res.status(201).json({
      ...joined.rows[0],
      password_protected: !!group.password_hash,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

// LIST GROUPS CURRENT USER IS IN
// GET /groups
export async function listGroups(req, res) {
  const userId = getSessionUser(req)?.id;
  const userEmail = getSessionUser(req)?.email;

  if (!userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  try {
    await applyAcceptedInvites(userId, userEmail);
    const sql = `
      SELECT
        g.id,
        g.name,
        g.description,
        g.owner_id,
        g.is_public,
        (g.password_hash IS NOT NULL) AS password_protected,
        g.created_at,
        gm.role AS my_role,
        COUNT(gm_all.user_id)::int AS member_count
      FROM groups g
      JOIN group_members gm ON gm.group_id = g.id
      LEFT JOIN group_members gm_all ON gm_all.group_id = g.id
      WHERE gm.user_id = $1
      GROUP BY g.id, gm.role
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
  const userId = getSessionUser(req)?.id;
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
        (g.password_hash IS NOT NULL) AS password_protected,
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
        u.full_name,
        u.email,
        u.email AS username,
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
  const userId = getSessionUser(req)?.id;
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

// GET /groups/permissions/defaults/role/:role
export async function getDefaultRolePermissionsController(req, res) {
  const role = req.params.role;
  if (!role) {
    return res.status(400).json({ error: "role is required" });
  }

  const defaults = getDefaultRolePermissions(role);
  if (!defaults) {
    return res.status(400).json({ error: "Invalid role" });
  }

  return res.json(defaults);
}

// TRANSFER OWNERSHIP
// POST /groups/:groupId/transfer-ownership
export async function transferGroupOwnership(req, res) {
  const userId = getSessionUser(req)?.id;
  const groupId = req.params.groupId || req.body?.groupId;
  const { newOwner } = req.body || {};

  if (!userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  if (!groupId) {
    return res.status(400).json({ error: "groupId is required" });
  }
  if (!newOwner) {
    return res.status(400).json({ error: "newOwner is required" });
  }

  try {
    const roleCheck = await requireGroupRole(groupId, userId, ["owner"]);
    if (!roleCheck.ok) {
      return res.status(403).json({ error: roleCheck.error });
    }

    const targetUserId = await resolveUserIdFromIdentifier(newOwner);
    if (!targetUserId) {
      return res.status(404).json({ error: "Target user not found" });
    }
    if (targetUserId === userId) {
      return res.status(400).json({ error: "Already the owner" });
    }

    const memberCheck = await pool.query(
      "SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2",
      [groupId, targetUserId]
    );
    if (memberCheck.rowCount === 0) {
      return res.status(400).json({ error: "Target user is not a member of this group" });
    }

    await pool.query("BEGIN");
    await pool.query("UPDATE groups SET owner_id = $1 WHERE id = $2", [targetUserId, groupId]);
    await pool.query(
      "UPDATE group_members SET role = 'admin' WHERE group_id = $1 AND user_id = $2",
      [groupId, userId]
    );
    await pool.query(
      "UPDATE group_members SET role = 'owner' WHERE group_id = $1 AND user_id = $2",
      [groupId, targetUserId]
    );
    await pool.query("COMMIT");

    return res.json({ success: true });
  } catch (error) {
    await pool.query("ROLLBACK");
    return handleError(res, error);
  }
}

// INVITE TO GROUP
// POST /groups/:groupId/invite
export async function inviteToGroup(req, res) {
  const inviterId = getSessionUser(req)?.id;
  const groupId = req.params.groupId || req.body?.groupId;
  const { inviteeId = null, inviteeEmail = null, role = "member" } = req.body || {};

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
    const invitePermission = await resolveGroupPermission({
      groupId,
      userId: inviterId,
      permission: "can_invite",
    });
    if (!invitePermission.allowed) {
      return res.status(403).json({ error: "Insufficient permissions to invite members." });
    }

    if (!isRoleAllowed(role)) {
      return res.status(400).json({ error: "Invalid role assignment" });
    }

    const token = crypto.randomUUID();

    const groupResult = await pool.query(
      "SELECT id, name FROM groups WHERE id = $1",
      [groupId]
    );
    const groupName = groupResult.rows[0]?.name || "your group";

    const inviterResult = await pool.query(
      "SELECT full_name, email FROM users WHERE id = $1",
      [inviterId]
    );
    const inviterName =
      inviterResult.rows[0]?.full_name || inviterResult.rows[0]?.email || "Someone";

    let resolvedInviteeEmail = inviteeEmail;
    if (!resolvedInviteeEmail && inviteeId) {
      const inviteeResult = await pool.query(
        "SELECT email FROM users WHERE id = $1",
        [inviteeId]
      );
      resolvedInviteeEmail = inviteeResult.rows[0]?.email || null;
    }

    const sql = `
      INSERT INTO group_invitations (
        group_id,
        inviter_id,
        invitee_id,
        invitee_email,
        role,
        status,
        token
      )
      VALUES ($1, $2, $3, $4, $5, 'pending', $6)
      RETURNING id, group_id, inviter_id, invitee_id, invitee_email, role, status, token, created_at
    `;
    const result = await pool.query(sql, [
      groupId,
      inviterId,
      inviteeId,
      resolvedInviteeEmail,
      role,
      token,
    ]);

    const frontendOrigin = getFrontendOrigin();
    const inviteUrl = `${frontendOrigin}/groups/invite?token=${token}`;

    if (resolvedInviteeEmail) {
      await sendGroupInviteEmail({
        to: resolvedInviteeEmail,
        inviterName,
        groupName,
        inviteUrl,
      });
    }

    return res.status(201).json({ ...result.rows[0], inviteUrl });
  } catch (error) {
    return handleError(res, error);
  }
}

// ACCEPT INVITE
// GET /groups/invitations/accept?token=...
export async function acceptGroupInvitation(req, res) {
  const token = req.query?.token;
  const user = getSessionUser(req);

  if (!token) {
    return res.status(400).json({ error: "token is required" });
  }

  try {
    const inviteResult = await pool.query(
      `
        SELECT
          id,
          group_id,
          invitee_id,
          invitee_email,
          role,
          status,
          expires_at
        FROM group_invitations
        WHERE token = $1
      `,
      [token]
    );

    if (inviteResult.rowCount === 0) {
      return res.status(404).json({ error: "Invitation not found" });
    }

    const invite = inviteResult.rows[0];
    if (invite.status !== "pending") {
      return res.status(400).json({ error: "Invitation already processed" });
    }
    if (invite.expires_at && new Date(invite.expires_at) < new Date()) {
      return res.status(400).json({ error: "Invitation expired" });
    }

    if (user) {
      if (invite.invitee_id && invite.invitee_id !== user.id) {
        return res.status(403).json({ error: "This invite is not for your account" });
      }
      if (invite.invitee_email && invite.invitee_email.toLowerCase() !== user.email?.toLowerCase()) {
        return res.status(403).json({ error: "This invite is not for your email" });
      }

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
        SET status = 'accepted'
        WHERE id = $1
      `,
      [invite.id]
    );

    return res.json({
      success: true,
      group_id: invite.group_id,
      membership_created: !!user,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

// UPDATE MEMBER ROLE
// PATCH /groups/:groupId/members/:memberId
export async function updateMemberRole(req, res) {
  const userId = getSessionUser(req)?.id;
  const groupId = req.params.groupId;
  const memberId = req.params.memberId;
  const { role } = req.body || {};

  if (!userId) return res.status(401).json({ error: "Not authenticated" });
  if (!groupId || !memberId) {
    return res.status(400).json({ error: "groupId and memberId are required" });
  }
  if (!isRoleAllowed(role)) {
    return res.status(400).json({ error: "Invalid role assignment" });
  }

  try {
    const managePermission = await resolveGroupPermission({
      groupId,
      userId,
      permission: "can_manage_members",
    });
    if (!managePermission.allowed) {
      return res.status(403).json({ error: "Insufficient permissions to manage members." });
    }

    const targetRole = await pool.query(
      "SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2",
      [groupId, memberId]
    );
    if (targetRole.rowCount === 0) {
      return res.status(404).json({ error: "Member not found" });
    }
    const targetRoleValue = targetRole.rows[0].role;
    if (targetRoleValue === "owner") {
      return res.status(400).json({ error: "Cannot change owner role" });
    }
    if (targetRoleValue === "admin" && managePermission.role !== "owner") {
      return res.status(403).json({ error: "Only the owner can change admin roles." });
    }

    await pool.query(
      "UPDATE group_members SET role = $1 WHERE group_id = $2 AND user_id = $3",
      [role, groupId, memberId]
    );
    return res.json({ success: true, role });
  } catch (error) {
    return handleError(res, error);
  }
}

// REMOVE MEMBER
// DELETE /groups/:groupId/members/:memberId
export async function removeMember(req, res) {
  const userId = getSessionUser(req)?.id;
  const groupId = req.params.groupId;
  const memberId = req.params.memberId;

  if (!userId) return res.status(401).json({ error: "Not authenticated" });
  if (!groupId || !memberId) {
    return res.status(400).json({ error: "groupId and memberId are required" });
  }

  try {
    const managePermission = await resolveGroupPermission({
      groupId,
      userId,
      permission: "can_manage_members",
    });
    if (!managePermission.allowed) {
      return res.status(403).json({ error: "Insufficient permissions to manage members." });
    }

    const targetRole = await pool.query(
      "SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2",
      [groupId, memberId]
    );
    if (targetRole.rowCount === 0) {
      return res.status(404).json({ error: "Member not found" });
    }
    const targetRoleValue = targetRole.rows[0].role;
    if (targetRoleValue === "owner") {
      return res.status(400).json({ error: "Cannot remove the owner" });
    }
    if (targetRoleValue === "admin" && managePermission.role !== "owner") {
      return res.status(403).json({ error: "Only the owner can remove admins." });
    }

    await pool.query(
      "DELETE FROM group_members WHERE group_id = $1 AND user_id = $2",
      [groupId, memberId]
    );
    return res.json({ success: true });
  } catch (error) {
    return handleError(res, error);
  }
}

// DELETE GROUP
// DELETE /groups/:groupId
export async function deleteGroup(req, res) {
  const userId = getSessionUser(req)?.id;
  const groupId = req.params.groupId;

  if (!userId) return res.status(401).json({ error: "Not authenticated" });
  if (!groupId) return res.status(400).json({ error: "groupId is required" });

  try {
    const deletePermission = await resolveGroupPermission({
      groupId,
      userId,
      permission: "can_delete_group",
    });
    if (!deletePermission.allowed) {
      return res.status(403).json({ error: "Insufficient permissions to delete the group." });
    }

    await pool.query("DELETE FROM groups WHERE id = $1", [groupId]);
    return res.json({ success: true });
  } catch (error) {
    return handleError(res, error);
  }
}

const PERMISSION_FIELDS = [
  "can_view",
  "can_upload",
  "can_overwrite",
  "can_delete_file",
  "can_manage_members",
  "can_invite",
  "can_delete_group",
];

function sanitizePermissionBody(body) {
  const payload = {};
  PERMISSION_FIELDS.forEach((field) => {
    if (field in body) {
      const value = body[field];
      if (value === null) {
        payload[field] = null;
      } else if (value === true || value === false) {
        payload[field] = value;
      } else if (typeof value === "string") {
        if (value.toLowerCase() === "true") payload[field] = true;
        if (value.toLowerCase() === "false") payload[field] = false;
      }
    }
  });
  return payload;
}

async function requireManageMembers(groupId, userId) {
  const perm = await resolveGroupPermission({
    groupId,
    userId,
    permission: "can_manage_members",
  });
  if (!perm.allowed) {
    return { ok: false, error: "Insufficient permissions to manage members." };
  }
  return { ok: true };
}

export async function getGroupRolePermissions(req, res) {
  const userId = getSessionUser(req)?.id;
  const groupId = req.params.groupId;
  const role = req.params.role;

  if (!userId) return res.status(401).json({ error: "Not authenticated" });
  if (!groupId || !role) return res.status(400).json({ error: "groupId and role are required" });

  const manage = await requireManageMembers(groupId, userId);
  if (!manage.ok) return res.status(403).json({ error: manage.error });

  try {
    const result = await pool.query(
      "SELECT * FROM group_role_permissions WHERE group_id = $1 AND role = $2",
      [groupId, role]
    );
    return res.json(result.rows[0] || null);
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getMyGroupPermissions(req, res) {
  const userId = getSessionUser(req)?.id;
  const groupId = req.params.groupId;

  if (!userId) return res.status(401).json({ error: "Not authenticated" });
  if (!groupId) return res.status(400).json({ error: "groupId is required" });

  try {
    const resolved = await resolveGroupPermissions({ groupId, userId });
    if (!resolved.role) {
      return res.status(403).json({ error: "Not a member of this group" });
    }
    return res.json({
      role: resolved.role,
      ...resolved.permissions,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getGroupUserPermissions(req, res) {
  const userId = getSessionUser(req)?.id;
  const groupId = req.params.groupId;
  const targetIdentifier = req.params.userId;

  if (!userId) return res.status(401).json({ error: "Not authenticated" });
  if (!groupId || !targetIdentifier) {
    return res.status(400).json({ error: "groupId and user identifier are required" });
  }

  const manage = await requireManageMembers(groupId, userId);
  if (!manage.ok) return res.status(403).json({ error: manage.error });

  try {
    const targetUserId = await resolveUserIdFromIdentifier(targetIdentifier);
    if (!targetUserId) {
      return res.status(404).json({ error: "User not found" });
    }

    const result = await pool.query(
      "SELECT * FROM group_user_permissions WHERE group_id = $1 AND user_id = $2",
      [groupId, targetUserId]
    );
    return res.json(result.rows[0] || null);
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getGroupFileRolePermissions(req, res) {
  const userId = getSessionUser(req)?.id;
  const groupId = req.params.groupId;
  const fileId = req.params.fileId;
  const role = req.params.role;

  if (!userId) return res.status(401).json({ error: "Not authenticated" });
  if (!groupId || !fileId || !role) {
    return res.status(400).json({ error: "groupId, fileId, and role are required" });
  }

  const manage = await requireManageMembers(groupId, userId);
  if (!manage.ok) return res.status(403).json({ error: manage.error });

  try {
    const result = await pool.query(
      "SELECT * FROM group_file_role_permissions WHERE file_id = $1 AND role = $2",
      [fileId, role]
    );
    return res.json(result.rows[0] || null);
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getGroupFileUserPermissions(req, res) {
  const userId = getSessionUser(req)?.id;
  const groupId = req.params.groupId;
  const fileId = req.params.fileId;
  const targetIdentifier = req.params.userId;

  if (!userId) return res.status(401).json({ error: "Not authenticated" });
  if (!groupId || !fileId || !targetIdentifier) {
    return res.status(400).json({ error: "groupId, fileId, and user identifier are required" });
  }

  const manage = await requireManageMembers(groupId, userId);
  if (!manage.ok) return res.status(403).json({ error: manage.error });

  try {
    const targetUserId = await resolveUserIdFromIdentifier(targetIdentifier);
    if (!targetUserId) {
      return res.status(404).json({ error: "User not found" });
    }

    const result = await pool.query(
      "SELECT * FROM group_file_user_permissions WHERE file_id = $1 AND user_id = $2",
      [fileId, targetUserId]
    );
    return res.json(result.rows[0] || null);
  } catch (error) {
    return handleError(res, error);
  }
}

export async function setGroupRolePermissions(req, res) {
  const userId = getSessionUser(req)?.id;
  const groupId = req.params.groupId;
  const role = req.params.role;

  if (!userId) return res.status(401).json({ error: "Not authenticated" });
  if (!groupId || !role) return res.status(400).json({ error: "groupId and role are required" });

  const manage = await requireManageMembers(groupId, userId);
  if (!manage.ok) return res.status(403).json({ error: manage.error });

  const payload = sanitizePermissionBody(req.body || {});
  if (Object.keys(payload).length === 0) {
    return res.status(400).json({ error: "No permissions provided" });
  }

  try {
    const fields = Object.keys(payload);
    const sets = fields.map((field, index) => `${field} = $${index + 3}`);
    const values = fields.map((field) => payload[field]);

    const query = `
      INSERT INTO group_role_permissions (group_id, role, ${fields.join(", ")})
      VALUES ($1, $2, ${fields.map((_, idx) => `$${idx + 3}`).join(", ")})
      ON CONFLICT (group_id, role)
      DO UPDATE SET ${sets.join(", ")}
      RETURNING *
    `;

    const result = await pool.query(query, [groupId, role, ...values]);
    return res.json(result.rows[0]);
  } catch (error) {
    return handleError(res, error);
  }
}

export async function setGroupUserPermissions(req, res) {
  const userId = getSessionUser(req)?.id;
  const groupId = req.params.groupId;
  const targetIdentifier = req.params.userId;

  if (!userId) return res.status(401).json({ error: "Not authenticated" });
  if (!groupId || !targetIdentifier) {
    return res.status(400).json({ error: "groupId and user identifier are required" });
  }

  const manage = await requireManageMembers(groupId, userId);
  if (!manage.ok) return res.status(403).json({ error: manage.error });

  const payload = sanitizePermissionBody(req.body || {});
  if (Object.keys(payload).length === 0) {
    return res.status(400).json({ error: "No permissions provided" });
  }

  try {
    const targetUserId = await resolveUserIdFromIdentifier(targetIdentifier);
    if (!targetUserId) {
      return res.status(404).json({ error: "User not found" });
    }

    const fields = Object.keys(payload);
    const sets = fields.map((field, index) => `${field} = $${index + 3}`);
    const values = fields.map((field) => payload[field]);

    const query = `
      INSERT INTO group_user_permissions (group_id, user_id, ${fields.join(", ")})
      VALUES ($1, $2, ${fields.map((_, idx) => `$${idx + 3}`).join(", ")})
      ON CONFLICT (group_id, user_id)
      DO UPDATE SET ${sets.join(", ")}
      RETURNING *
    `;

    const result = await pool.query(query, [groupId, targetUserId, ...values]);
    return res.json(result.rows[0]);
  } catch (error) {
    return handleError(res, error);
  }
}

export async function setGroupFileRolePermissions(req, res) {
  const userId = getSessionUser(req)?.id;
  const groupId = req.params.groupId;
  const fileId = req.params.fileId;
  const role = req.params.role;

  if (!userId) return res.status(401).json({ error: "Not authenticated" });
  if (!groupId || !fileId || !role) {
    return res.status(400).json({ error: "groupId, fileId, and role are required" });
  }

  const manage = await requireManageMembers(groupId, userId);
  if (!manage.ok) return res.status(403).json({ error: manage.error });

  const payload = sanitizePermissionBody(req.body || {});
  const filePayload = {};
  if ("can_view" in payload) filePayload.can_view = payload.can_view;
  if ("can_overwrite" in payload) filePayload.can_overwrite = payload.can_overwrite;
  if ("can_delete_file" in payload) filePayload.can_delete_file = payload.can_delete_file;
  if (Object.keys(filePayload).length === 0) {
    return res.status(400).json({ error: "No permissions provided" });
  }

  try {
    const fields = Object.keys(filePayload);
    const sets = fields.map((field, index) => `${field} = $${index + 3}`);
    const values = fields.map((field) => filePayload[field]);

    const query = `
      INSERT INTO group_file_role_permissions (file_id, role, ${fields.join(", ")})
      VALUES ($1, $2, ${fields.map((_, idx) => `$${idx + 3}`).join(", ")})
      ON CONFLICT (file_id, role)
      DO UPDATE SET ${sets.join(", ")}
      RETURNING *
    `;

    const result = await pool.query(query, [fileId, role, ...values]);
    return res.json(result.rows[0]);
  } catch (error) {
    return handleError(res, error);
  }
}

export async function setGroupFileUserPermissions(req, res) {
  const userId = getSessionUser(req)?.id;
  const groupId = req.params.groupId;
  const fileId = req.params.fileId;
  const targetIdentifier = req.params.userId;

  if (!userId) return res.status(401).json({ error: "Not authenticated" });
  if (!groupId || !fileId || !targetIdentifier) {
    return res.status(400).json({ error: "groupId, fileId, and user identifier are required" });
  }

  const manage = await requireManageMembers(groupId, userId);
  if (!manage.ok) return res.status(403).json({ error: manage.error });

  const payload = sanitizePermissionBody(req.body || {});
  const filePayload = {};
  if ("can_view" in payload) filePayload.can_view = payload.can_view;
  if ("can_overwrite" in payload) filePayload.can_overwrite = payload.can_overwrite;
  if ("can_delete_file" in payload) filePayload.can_delete_file = payload.can_delete_file;
  if (Object.keys(filePayload).length === 0) {
    return res.status(400).json({ error: "No permissions provided" });
  }

  try {
    const targetUserId = await resolveUserIdFromIdentifier(targetIdentifier);
    if (!targetUserId) {
      return res.status(404).json({ error: "User not found" });
    }

    const fields = Object.keys(filePayload);
    const sets = fields.map((field, index) => `${field} = $${index + 3}`);
    const values = fields.map((field) => filePayload[field]);

    const query = `
      INSERT INTO group_file_user_permissions (file_id, user_id, ${fields.join(", ")})
      VALUES ($1, $2, ${fields.map((_, idx) => `$${idx + 3}`).join(", ")})
      ON CONFLICT (file_id, user_id)
      DO UPDATE SET ${sets.join(", ")}
      RETURNING *
    `;

    const result = await pool.query(query, [fileId, targetUserId, ...values]);
    return res.json(result.rows[0]);
  } catch (error) {
    return handleError(res, error);
  }
}

// LIST GROUP FILES
// GET /groups/:groupId/files
export async function listGroupFiles(req, res) {
  const userId = getSessionUser(req)?.id;
  const groupId = req.params.groupId;

  if (!userId) return res.status(401).json({ error: "Not authenticated" });
  if (!groupId) return res.status(400).json({ error: "groupId is required" });

  try {
    const viewPermission = await resolveGroupPermission({
      groupId,
      userId,
      permission: "can_view",
    });
    if (!viewPermission.allowed) {
      return res.status(403).json({ error: "Insufficient permissions to view group files." });
    }

    const result = await pool.query(
      `
        SELECT
          f.id,
          f.filename,
          f.mime_type,
          f.owner_id,
          f.created_at,
          f.updated_at
        FROM group_files gf
        JOIN files f ON f.id = gf.file_id
        WHERE gf.group_id = $1
        ORDER BY f.created_at DESC
      `,
      [groupId]
    );

    return res.json(result.rows);
  } catch (error) {
    return handleError(res, error);
  }
}

// DISCOVER GROUPS
// GET /groups/discover?search=...
export async function discoverGroups(req, res) {
  const userId = getSessionUser(req)?.id;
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
        (g.password_hash IS NOT NULL) AS password_protected,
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

// PREVIEW INVITE (public — does not accept or reveal full email)
// GET /groups/invitations/preview?token=...
export async function previewGroupInvitation(req, res) {
  const token = req.query?.token;
  if (!token) return res.status(400).json({ error: "token is required" });

  try {
    const result = await pool.query(
      `SELECT
         gi.invitee_email,
         gi.role,
         gi.status,
         gi.expires_at,
         g.name AS group_name,
         u.full_name AS inviter_name
       FROM group_invitations gi
       JOIN groups g ON g.id = gi.group_id
       JOIN users u ON u.id = gi.inviter_id
       WHERE gi.token = $1`,
      [token]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Invitation not found" });
    }

    const invite = result.rows[0];

    if (invite.status !== "pending") {
      return res.status(400).json({ error: "Invitation already used" });
    }
    if (invite.expires_at && new Date(invite.expires_at) < new Date()) {
      return res.status(400).json({ error: "Invitation has expired" });
    }

    const maskedEmail = invite.invitee_email ? maskEmail(invite.invitee_email) : null;

    return res.json({
      groupName: invite.group_name,
      inviterName: invite.inviter_name,
      inviteeEmail: maskedEmail,
      role: invite.role,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

function maskEmail(email) {
  const atIndex = email.indexOf("@");
  if (atIndex <= 0) return "***";
  const local = email.slice(0, atIndex);
  const domain = email.slice(atIndex);
  const visible = local.length <= 2 ? "" : local[0];
  return `${visible}***${domain}`;
}

export async function pingGroupService(req, res) {
  return res.json({ status: "Group service is operational." });
}
