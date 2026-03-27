/**
 * Role-Based Access Control (RBAC) Middleware
 * Defines permissions for student, ta, instructor, and admin roles
 */

export const USER_ROLES = ["member", "student", "ta", "instructor", "admin"];

// Permission definitions
const PERMISSIONS = {
  // File operations
  'files:upload': ['member', 'student', 'ta', 'instructor', 'admin'],
  'files:download': ['member', 'student', 'ta', 'instructor', 'admin'],
  'files:delete': ['ta', 'instructor', 'admin'],
  'files:share': ['member', 'student', 'ta', 'instructor', 'admin'],
  'files:version_history': ['member', 'student', 'ta', 'instructor', 'admin'],
  'files:restore_version': ['ta', 'instructor', 'admin'],

  // Group operations
  'groups:create': ['member', 'student', 'ta', 'instructor', 'admin'],
  'groups:invite': ['member', 'student', 'ta', 'instructor', 'admin'],
  'groups:manage': ['ta', 'instructor', 'admin'],
  'groups:delete': ['instructor', 'admin'],
  'groups:join': ['member', 'student', 'ta', 'instructor', 'admin'],

  // User management
  'users:edit_own': ['member', 'student', 'ta', 'instructor', 'admin'],
  'users:edit_other': ['admin'],
  'users:view_all': ['ta', 'instructor', 'admin'],

  // Admin operations
  'admin:manage_users': ['admin'],
  'admin:manage_roles': ['admin'],
};

/**
 * Check if a role has a specific permission
 */
export function hasPermission(role, permission) {
  const allowedRoles = PERMISSIONS[permission];
  if (!allowedRoles) {
    console.warn(`Unknown permission: ${permission}`);
    return false;
  }
  return allowedRoles.includes(role);
}

/**
 * Middleware factory: require authentication
 */
export function requireAuth(req, res, next) {
  if (!req.session?.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}

/**
 * Middleware factory: require specific permission
 */
export function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.session?.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const userRole = req.session.user.role;
    if (!hasPermission(userRole, permission)) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        required_permission: permission,
        user_role: userRole,
      });
    }

    next();
  };
}

/**
 * Middleware factory: require one of multiple permissions
 */
export function requireAnyPermission(...permissions) {
  return (req, res, next) => {
    if (!req.session?.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const userRole = req.session.user.role;
    const hasAny = permissions.some((permission) =>
      hasPermission(userRole, permission)
    );

    if (!hasAny) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        required_permissions: permissions,
        user_role: userRole,
      });
    }

    next();
  };
}

/**
 * Middleware: Check if user owns a resource
 * Assumes req.userId and req.resourceOwnerId are set
 */
export function requireOwner(req, res, next) {
  if (!req.session?.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const userId = req.session.user.id;
  const resourceOwnerId = req.resourceOwnerId;

  if (userId !== resourceOwnerId && req.session.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied: not owner of resource' });
  }

  next();
}

/**
 * Get role hierarchy (higher number = higher privilege)
 */
export function getRoleHierarchy(role) {
  const hierarchy = {
    student: 1,
    ta: 2,
    instructor: 3,
    admin: 4,
  };
  return hierarchy[role] || 0;
}

/**
 * Check if one role is higher or equal to another
 */
export function isRoleAtLeast(userRole, minimumRole) {
  return getRoleHierarchy(userRole) >= getRoleHierarchy(minimumRole);
}

/**
 * Get all roles with at least a certain privilege level
 */
export function getRolesAtLevel(minimumRole) {
  const hierarchy = {
    student: 1,
    ta: 2,
    instructor: 3,
    admin: 4,
  };
  const minLevel = hierarchy[minimumRole];
  return Object.entries(hierarchy)
    .filter(([_, level]) => level >= minLevel)
    .map(([role, _]) => role);
}
