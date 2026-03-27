export function validatePasswordPolicy(pw) {
  if (pw.length < 12) return "Password must be at least 12 characters.";
  if (!/[A-Z]/.test(pw)) return "Password must include an uppercase letter.";
  if (!/[a-z]/.test(pw)) return "Password must include a lowercase letter.";
  if (!/[0-9]/.test(pw)) return "Password must include a number.";
  if (!/[!@#$%^&*(),.?\":{}|<>]/.test(pw)) return "Password must include a special character.";
  return null;
}
