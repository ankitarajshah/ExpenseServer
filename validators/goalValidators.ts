import { z } from "zod";

export const createGoalSchema = z.object({
  name: z.string().min(1),
  targetAmount: z.number().positive(),
  targetDate: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const updateGoalSchema = z.object({
  name: z.string().min(1).optional(),
  targetAmount: z.number().positive().optional(),
  targetDate: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const createContributionSchema = z.object({
  amount: z.number().positive(),
  date: z.string().optional(),
  note: z.string().nullable().optional(),
});
