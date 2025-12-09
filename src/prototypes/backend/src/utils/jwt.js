import jwt from "jsonwebtoken";

export function signMfaToken(userId) {
  return jwt.sign(
    { sub: userId, purpose: "mfa-login" },
    process.env.MFA_TOKEN_SECRET,
    { expiresIn: "10m" }
  );
}

export function verifyMfaToken(token) {
  return jwt.verify(token, process.env.MFA_TOKEN_SECRET);
}
