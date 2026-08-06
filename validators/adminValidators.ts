import { z } from "zod";

export const changeRoleSchema = z.object({
  role: z.enum(["user", "admin"]),
});

export const setActiveSchema = z.object({
  isActive: z.boolean(),
});

export const updateSettingSchema = z.object({
  value: z.union([z.boolean(), z.number(), z.string()]),
});
