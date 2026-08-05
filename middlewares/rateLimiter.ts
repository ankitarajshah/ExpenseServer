import rateLimit from "express-rate-limit";

// Enforcing real request limits inside the automated test suite would make
// it flaky by design — a thorough auth test run legitimately makes more
// than 10 requests to /login, /register, etc. within the same window.
const skipInTest = () => process.env.NODE_ENV === "test";

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: { success: false, message: "Too many requests, please try again later." },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: { success: false, message: "Too many attempts, please try again later." },
});
