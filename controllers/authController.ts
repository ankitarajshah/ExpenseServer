import { Request, Response } from "express";
import * as AuthService from "../services/authService";
import { AppError } from "../utils/AppError";
import { catchAsync } from "../utils/catchAsync";
import { User } from "../models/user";

const REFRESH_COOKIE_NAME = "refreshToken";
const REFRESH_COOKIE_PATH = "/api/auth";

const setRefreshCookie = (res: Response, token: string, expiresAt: Date) => {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: REFRESH_COOKIE_PATH,
    expires: expiresAt,
  });
};

const clearRefreshCookie = (res: Response) => {
  res.clearCookie(REFRESH_COOKIE_NAME, { path: REFRESH_COOKIE_PATH });
};

const sessionMeta = (req: Request) => ({
  userAgent: req.headers["user-agent"] ?? null,
  ipAddress: req.ip ?? null,
});

export const register = catchAsync(async (req: Request, res: Response) => {
  const user = await AuthService.register(req.body);
  res.status(201).json({ success: true, user });
});

export const verifyEmail = catchAsync(async (req: Request, res: Response) => {
  const user = await AuthService.verifyEmail(req.params.token);
  res.status(200).json({ success: true, user });
});

export const login = catchAsync(async (req: Request, res: Response) => {
  const { user, accessToken, refreshToken, refreshExpiresAt } =
    await AuthService.login(req.body, sessionMeta(req));
  setRefreshCookie(res, refreshToken, refreshExpiresAt);
  res.status(200).json({ success: true, user, accessToken });
});

export const refresh = catchAsync(async (req: Request, res: Response) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!token) {
    throw new AppError("No refresh token provided.", 401);
  }
  const { user, accessToken, refreshToken, refreshExpiresAt } =
    await AuthService.refresh(token, sessionMeta(req));
  setRefreshCookie(res, refreshToken, refreshExpiresAt);
  res.status(200).json({ success: true, user, accessToken });
});

export const logout = catchAsync(async (req: Request, res: Response) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (token) {
    await AuthService.logout(token);
  }
  clearRefreshCookie(res);
  res.status(200).json({ success: true, message: "Logged out." });
});

export const forgotPassword = catchAsync(async (req: Request, res: Response) => {
  await AuthService.forgotPassword(req.body.email);
  // Same response whether or not the email exists — see AuthService for why.
  res.status(200).json({
    success: true,
    message: "If an account with that email exists, a reset link has been sent.",
  });
});

export const resetPassword = catchAsync(async (req: Request, res: Response) => {
  await AuthService.resetPassword(req.params.token, req.body.password);
  res.status(200).json({ success: true, message: "Password has been reset." });
});

export const getSessions = catchAsync(async (req: Request, res: Response) => {
  const sessions = await AuthService.listSessions(req.user!.id);
  res.status(200).json({ success: true, sessions });
});

export const revokeSession = catchAsync(async (req: Request, res: Response) => {
  await AuthService.revokeSession(req.user!.id, req.params.id);
  res.status(200).json({ success: true, message: "Session revoked." });
});

export const me = catchAsync(async (req: Request, res: Response) => {
  const user = await User.findByPk(req.user!.id, {
    attributes: ["id", "name", "email", "role", "isEmailVerified", "createdAt"],
  });
  if (!user) {
    throw new AppError("Account no longer exists.", 401);
  }
  res.status(200).json({ success: true, user });
});
