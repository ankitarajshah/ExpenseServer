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

// A factory, not a single shared instance — express-rate-limit keys its
// counter by IP within one limiter instance, so reusing the same instance
// across /register, /login, /forgot-password, and /reset-password meant
// traffic on any one of them consumed the same 10-request budget as the
// other three, e.g. a handful of registration attempts from a shared IP
// could exhaust the count and block that IP's legitimate logins too.
export const createAuthLimiter = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    skip: skipInTest,
    message: { success: false, message: "Too many attempts, please try again later." },
  });
