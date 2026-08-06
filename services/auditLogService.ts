import type { Transaction } from "sequelize";
import { AuditLog } from "../models/auditLog";

interface RecordAuditLogInput {
  actorUserId: string;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  metadata?: Record<string, unknown> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

// Accepts an optional transaction so callers that must commit the mutation
// and its audit trail atomically (see adminService.ts, systemSettingService.ts)
// can nest this write into their own transaction instead of it committing
// independently.
export const record = async (input: RecordAuditLogInput, transaction?: Transaction) => {
  return AuditLog.create(
    {
      actorUserId: input.actorUserId,
      action: input.action,
      targetType: input.targetType ?? null,
      targetId: input.targetId ?? null,
      metadata: input.metadata ?? null,
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ?? null,
    },
    { transaction }
  );
};

export const list = async ({
  page,
  limit,
  actorUserId,
  action,
  targetType,
}: {
  page: number;
  limit: number;
  actorUserId?: string;
  action?: string;
  targetType?: string;
}) => {
  const where: Record<string, unknown> = {};
  if (actorUserId) where.actorUserId = actorUserId;
  if (action) where.action = action;
  if (targetType) where.targetType = targetType;

  const offset = (page - 1) * limit;
  const result = await AuditLog.findAndCountAll({
    where,
    limit,
    offset,
    order: [["createdAt", "DESC"]],
  });

  return {
    logs: result.rows,
    totalItems: result.count,
    totalPages: Math.ceil(result.count / limit),
    currentPage: page,
    limit,
  };
};
