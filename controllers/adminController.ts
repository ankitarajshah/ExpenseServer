import { Request, Response } from "express";
import * as AdminService from "../services/adminService";
import * as AuditLogService from "../services/auditLogService";
import * as SystemSettingService from "../services/systemSettingService";
import { AppError } from "../utils/AppError";
import { catchAsync } from "../utils/catchAsync";

const actionMeta = (req: Request) => ({
  userAgent: req.headers["user-agent"] ?? null,
  ipAddress: req.ip ?? null,
});

// No upper bound here used to mean `?limit=999999999` silently dumped an
// entire table, and `?limit=99999999999999999999` (more digits than a
// JS-safe integer) produced a value MySQL's LIMIT clause can't parse,
// surfacing as a raw 500 instead of just clamping to something sane.
const MAX_LIMIT = 100;

const parsePagination = (req: Request) => {
  const pageAsNumber = Number.parseInt(req.query.page as string, 10);
  const limitAsNumber = Number.parseInt(req.query.limit as string, 10);
  const limit =
    !Number.isNaN(limitAsNumber) && limitAsNumber > 0 ? limitAsNumber : 20;
  return {
    page: !Number.isNaN(pageAsNumber) && pageAsNumber > 0 ? pageAsNumber : 1,
    limit: Math.min(limit, MAX_LIMIT),
  };
};

export const listUsers = catchAsync(async (req: Request, res: Response) => {
  const { page, limit } = parsePagination(req);
  const result = await AdminService.listUsers({ page, limit });
  res.status(200).json({ success: true, ...result });
});

export const getUser = catchAsync(async (req: Request, res: Response) => {
  const detail = await AdminService.getUserById(req.params.id);
  if (!detail) {
    throw new AppError("User not found.", 404);
  }
  res.status(200).json({ success: true, ...detail });
});

export const changeUserRole = catchAsync(async (req: Request, res: Response) => {
  const user = await AdminService.changeUserRole(
    req.params.id,
    req.body.role,
    req.user!.id,
    actionMeta(req)
  );
  res.status(200).json({ success: true, user });
});

export const setUserActive = catchAsync(async (req: Request, res: Response) => {
  const user = await AdminService.setUserActive(
    req.params.id,
    req.body.isActive,
    req.user!.id,
    actionMeta(req)
  );
  res.status(200).json({ success: true, user });
});

export const revokeUserSessions = catchAsync(async (req: Request, res: Response) => {
  await AdminService.revokeUserSessions(req.params.id, req.user!.id, actionMeta(req));
  res.status(200).json({ success: true, message: "Sessions revoked." });
});

export const listSettings = catchAsync(async (req: Request, res: Response) => {
  const settings = await SystemSettingService.listSettings();
  res.status(200).json({ success: true, settings });
});

export const updateSetting = catchAsync(async (req: Request, res: Response) => {
  const setting = await SystemSettingService.updateSetting(
    req.params.key,
    req.body.value,
    req.user!.id,
    actionMeta(req)
  );
  res.status(200).json({ success: true, setting });
});

export const listAuditLogs = catchAsync(async (req: Request, res: Response) => {
  const { page, limit } = parsePagination(req);
  const result = await AuditLogService.list({
    page,
    limit,
    actorUserId: req.query.actorUserId as string | undefined,
    action: req.query.action as string | undefined,
    targetType: req.query.targetType as string | undefined,
  });
  res.status(200).json({ success: true, ...result });
});
