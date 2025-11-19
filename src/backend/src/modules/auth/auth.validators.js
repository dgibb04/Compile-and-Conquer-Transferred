export function validateRegisterInput({ name, email, password }) {
  if (!name || name.trim().length < 2)
    return "Name must be at least 2 characters.";

  if (!email || !email.includes("@"))
    return "A valid email is required.";

  if (!password)
    return "Password is required.";

  return null;
}

export function validateLoginInput({ email, password }) {
  if (!email || !email.includes("@"))
    return "Valid email is required.";

  if (!password)
    return "Password is required.";

  return null;
}
