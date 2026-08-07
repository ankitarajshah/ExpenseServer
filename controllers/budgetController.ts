import { Request, Response } from "express";
import * as BudgetService from "../services/budgetService";
import { AppError } from "../utils/AppError";
import { catchAsync } from "../utils/catchAsync";

// `?date=` lets a caller price out a past/future period on demand (progress
// is always computed live, never persisted — see budgetService) without
// storing per-period history rows. Falls back to "now" for anything
// missing/unparseable rather than erroring, since it's just a view lens.
const parseReferenceDate = (req: Request): Date => {
  const raw = req.query.date as string | undefined;
  if (!raw) {
    return new Date();
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};

export const createBudget = catchAsync(async (req: Request, res: Response) => {
  const budget = await BudgetService.createBudget(req.body, req.user!.id);
  res.status(201).json({ success: true, budget });
});

export const listBudgets = catchAsync(async (req: Request, res: Response) => {
  const budgets = await BudgetService.listBudgets(req.user!.id, parseReferenceDate(req));
  res.status(200).json({ success: true, budgets });
});

export const getBudget = catchAsync(async (req: Request, res: Response) => {
  const budget = await BudgetService.getBudgetById(
    req.params.id,
    req.user!.id,
    parseReferenceDate(req)
  );
  if (!budget) {
    throw new AppError("Budget not found.", 404);
  }
  res.status(200).json({ success: true, budget });
});

export const updateBudget = catchAsync(async (req: Request, res: Response) => {
  const budget = await BudgetService.updateBudget(req.params.id, req.body, req.user!.id);
  res.status(200).json({ success: true, budget });
});

export const deleteBudget = catchAsync(async (req: Request, res: Response) => {
  await BudgetService.deleteBudget(req.params.id, req.user!.id);
  res.status(200).json({ success: true, message: "Budget deleted successfully." });
});
