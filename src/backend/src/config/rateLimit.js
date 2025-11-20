import rateLimit from "express-rate-limit";

export const loginLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5,
  message: { error: "Too many login attempts. Try again in 1 minute." },
  standardHeaders: true,
  legacyHeaders: false
});
