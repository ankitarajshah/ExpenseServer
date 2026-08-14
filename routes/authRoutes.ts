import { Router } from "express";
import * as AuthController from "../controllers/authController";
import { authenticate } from "../middlewares/authenticate";
import { createAuthLimiter } from "../middlewares/rateLimiter";
import { validateRequest } from "../utils/validateRequest";
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validators/authValidators";

const router = Router();

// A separate limiter instance per endpoint — see createAuthLimiter's comment
// — so traffic against one auth action can't exhaust the request budget for
// an unrelated one sharing the same caller IP.
router.post(
  "/register",
  createAuthLimiter(),
  validateRequest(registerSchema),
  AuthController.register
);
router.get("/verify-email/:token", AuthController.verifyEmail);
router.post(
  "/login",
  createAuthLimiter(),
  validateRequest(loginSchema),
  AuthController.login
);
router.post("/refresh", AuthController.refresh);
router.post("/logout", AuthController.logout);
router.post(
  "/forgot-password",
  createAuthLimiter(),
  validateRequest(forgotPasswordSchema),
  AuthController.forgotPassword
);
router.post(
  "/reset-password/:token",
  createAuthLimiter(),
  validateRequest(resetPasswordSchema),
  AuthController.resetPassword
);

router.get("/me", authenticate, AuthController.me);
router.get("/sessions", authenticate, AuthController.getSessions);
router.delete("/sessions/:id", authenticate, AuthController.revokeSession);

export default router;
