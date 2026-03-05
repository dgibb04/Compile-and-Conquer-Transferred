import { pool } from "../../database/index.js";

const DEFAULT_ROLE_PERMISSIONS = {
  owner: {
    can_view: true,
    can_upload: true,
    can_overwrite: true,
    can_delete_file: true,
    can_manage_members: true,
    can_invite: true,
    can_delete_group: true,
  },
  admin: {
    can_view: true,
    can_upload: true,
    can_overwrite: true,
    can_delete_file: true,
    can_manage_members: true,
    can_invite: true,
    can_delete_group: true,
  },
  instructor: {
    can_view: true,
    can_upload: true,
    can_overwrite: true,
    can_delete_file: true,
    can_manage_members: true,
    can_invite: true,
    can_delete_group: false,
  },
  ta: {
    can_view: true,
    can_upload: true,
    can_overwrite: true,
    can_delete_file: true,
    can_manage_members: true,
    can_invite: true,
    can_delete_group: false,
  },
  student: {
    can_view: true,
    can_upload: true,
    can_overwrite: false,
    can_delete_file: false,
    can_manage_members: false,
    can_invite: false,
    can_delete_group: false,
  },
  member: {
    can_view: true,
    can_upload: true,
    can_overwrite: false,
    can_delete_file: false,
    can_manage_members: false,
    can_invite: false,
    can_delete_group: false,
  },
};

const PERMISSION_KEYS = [
  "can_view",
  "can_upload",
  "can_overwrite",
  "can_delete_file",
  "can_manage_members",
  "can_invite",
  "can_delete_group",
];

export const GROUP_PERMISSION_KEYS = [...PERMISSION_KEYS];

export function getDefaultRolePermissions(role) {
  return DEFAULT_ROLE_PERMISSIONS[role] || DEFAULT_ROLE_PERMISSIONS.member;
}

function resolvePermissionValue({ userOverride, roleOverride, defaultRole, key }) {
  if (userOverride && userOverride[key] !== null && userOverride[key] !== undefined) {
    return userOverride[key];
  }
  if (roleOverride && roleOverride[key] !== null && roleOverride[key] !== undefined) {
    return roleOverride[key];
  }
  return defaultRole?.[key] ?? false;
}

/**
 * Get group role and user-level overrides in parallel (optimization: 1 sequential roundtrip instead of 2)
 */
async function getGroupRoleAndUserOverrides(groupId, userId) {
  const [memberResult, userOverrideResult] = await Promise.all([
    pool.query(
      "SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2",
      [groupId, userId]
    ),
    pool.query(
      "SELECT * FROM group_user_permissions WHERE group_id = $1 AND user_id = $2",
      [groupId, userId]
    ),
  ]);

  const role = memberResult.rows[0]?.role || null;
  const userOverride = userOverrideResult.rows[0] || null;

  return { role, userOverride };
}

/**
 * Get role-level overrides for a given role (called after we know the role)
 */
async function getRoleOverrides(groupId, role) {
  if (!role) return null;

  const result = await pool.query(
    "SELECT * FROM group_role_permissions WHERE group_id = $1 AND role = $2",
    [groupId, role]
  );
  return result.rows[0] || null;
}

async function getFileOverrides(fileId, userId, role) {
  const [userOverride, roleOverride] = await Promise.all([
    pool.query(
      "SELECT * FROM group_file_user_permissions WHERE file_id = $1 AND user_id = $2",
      [fileId, userId]
    ),
    pool.query(
      "SELECT * FROM group_file_role_permissions WHERE file_id = $1 AND role = $2",
      [fileId, role]
    ),
  ]);

  return {
    userOverride: userOverride.rows[0] || null,
    roleOverride: roleOverride.rows[0] || null,
  };
}

export async function resolveGroupPermission({
  groupId,
  userId,
  fileId = null,
  permission,
}) {
  const all = await resolveGroupPermissions({ groupId, userId, fileId });
  const key = PERMISSION_KEYS.includes(permission) ? permission : null;
  if (!key) return { allowed: false, role: all.role };
  return { allowed: all.permissions[key], role: all.role };
}

export async function resolveGroupPermissions({
  groupId,
  userId,
  fileId = null,
}) {
  // Optimize: fetch role and user-level overrides in parallel (1 roundtrip)
  const { role, userOverride: groupUserOverride } = await getGroupRoleAndUserOverrides(groupId, userId);

  if (!role) {
    return {
      role: null,
      permissions: PERMISSION_KEYS.reduce((acc, key) => {
        acc[key] = false;
        return acc;
      }, {}),
    };
  }

  // Fetch role-level overrides for the group
  const groupRoleOverride = await getRoleOverrides(groupId, role);

  const defaultRole = DEFAULT_ROLE_PERMISSIONS[role] || DEFAULT_ROLE_PERMISSIONS.member;

  let fileOverrides = null;
  if (fileId) {
    fileOverrides = await getFileOverrides(fileId, userId, role);
  }

  // File-level overrides take priority, fall back to group-level
  const userOverride = fileOverrides?.userOverride || groupUserOverride;
  const roleOverride = fileOverrides?.roleOverride || groupRoleOverride;

  const permissions = PERMISSION_KEYS.reduce((acc, key) => {
    acc[key] = resolvePermissionValue({
      userOverride,
      roleOverride,
      defaultRole,
      key,
    });
    return acc;
  }, {});

  return { role, permissions };
}
