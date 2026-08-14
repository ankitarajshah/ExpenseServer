import { z } from "zod";

// A malformed :id (not a UUID) reaching Sequelize's findByPk throws a raw
// DB-driver error ("invalid input syntax for type uuid") instead of a clean
// 400 — and in non-production, errorHandler echoes that raw message and
// stack trace back in the response body.
export const userIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const changeRoleSchema = z.object({
  role: z.enum(["user", "admin"]),
});

export const setActiveSchema = z.object({
  isActive: z.boolean(),
});

export const updateSettingSchema = z.object({
  value: z.union([z.boolean(), z.number(), z.string()]),
});
