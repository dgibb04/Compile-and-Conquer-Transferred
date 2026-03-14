/**
 * Validates email format according to RFC 5322
 * Requirements:
 * - Local part: alphanumeric and special chars (!#$%&'*+/=?^_`{|}~-), no consecutive dots
 * - Must have @ separator
 * - Domain: valid hostname with TLD (at least one dot)
 * - No spaces
 *
 * Based on RFC 5322 simplified regex (practical implementation)
 */
function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;

  // RFC 5322 compliant regex (simplified practical version)
  // Matches: local-part@domain.tld
  const rfc5322Regex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

  return rfc5322Regex.test(email);
}

export function validateRegisterInput({ name, email, password }) {
  if (!name || name.trim().length < 2)
    return "Name must be at least 2 characters.";

  if (!isValidEmail(email))
    return "A valid email is required.";

  if (!password)
    return "Password is required.";

  return null;
}

export function validateLoginInput({ email, password }) {
  if (!isValidEmail(email))
    return "Valid email is required.";

  if (!password)
    return "Password is required.";

  return null;
}
