import { Router } from "express";
import * as AuthController from "../controllers/authController";
import { authenticate } from "../middlewares/authenticate";
import { authLimiter } from "../middlewares/rateLimiter";
import { validateRequest } from "../utils/validateRequest";
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validators/authValidators";

const router = Router();

router.post(
  "/register",
  authLimiter,
  validateRequest(registerSchema),
  AuthController.register
);
router.get("/verify-email/:token", AuthController.verifyEmail);
router.post("/login", authLimiter, validateRequest(loginSchema), AuthController.login);
router.post("/refresh", AuthController.refresh);
router.post("/logout", AuthController.logout);
router.post(
  "/forgot-password",
  authLimiter,
  validateRequest(forgotPasswordSchema),
  AuthController.forgotPassword
);
router.post(
  "/reset-password/:token",
  authLimiter,
  validateRequest(resetPasswordSchema),
  AuthController.resetPassword
);

router.get("/me", authenticate, AuthController.me);
router.get("/sessions", authenticate, AuthController.getSessions);
router.delete("/sessions/:id", authenticate, AuthController.revokeSession);

export default router;
