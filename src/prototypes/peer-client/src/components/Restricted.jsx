import { useNavigation } from "../context/NavigationContext";

export default function Restricted({
  allowedRoles = [],
  fallback = null,
  children,
}) {
  const { userRole, currentUser } = useNavigation();
  const effectiveRole = userRole || currentUser?.role || null;

  if (!Array.isArray(allowedRoles) || allowedRoles.length === 0) {
    return children;
  }

  if (!effectiveRole || !allowedRoles.includes(effectiveRole)) {
    return fallback;
  }

  return children;
}
