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

async function getGroupRole(groupId, userId) {
  const result = await pool.query(
    "SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2",
    [groupId, userId]
  );
  return result.rows[0]?.role || null;
}

async function getGroupOverrides(groupId, userId, role) {
  const [userOverride, roleOverride] = await Promise.all([
    pool.query(
      "SELECT * FROM group_user_permissions WHERE group_id = $1 AND user_id = $2",
      [groupId, userId]
    ),
    pool.query(
      "SELECT * FROM group_role_permissions WHERE group_id = $1 AND role = $2",
      [groupId, role]
    ),
  ]);

  return {
    userOverride: userOverride.rows[0] || null,
    roleOverride: roleOverride.rows[0] || null,
  };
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
  const role = await getGroupRole(groupId, userId);
  if (!role) {
    return {
      role: null,
      permissions: PERMISSION_KEYS.reduce((acc, key) => {
        acc[key] = false;
        return acc;
      }, {}),
    };
  }

  const defaultRole = DEFAULT_ROLE_PERMISSIONS[role] || DEFAULT_ROLE_PERMISSIONS.member;
  const groupOverrides = await getGroupOverrides(groupId, userId, role);

  let fileOverrides = null;
  if (fileId) {
    fileOverrides = await getFileOverrides(fileId, userId, role);
  }

  // User overrides take priority over role overrides at both group and file level
  const userOverride = fileOverrides?.userOverride || groupOverrides.userOverride;
  const roleOverride = fileOverrides?.roleOverride || groupOverrides.roleOverride;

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
