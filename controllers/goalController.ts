import { Request, Response } from "express";
import * as GoalService from "../services/goalService";
import { AppError } from "../utils/AppError";
import { catchAsync } from "../utils/catchAsync";

export const createGoal = catchAsync(async (req: Request, res: Response) => {
  const goal = await GoalService.createGoal(req.body, req.user!.id);
  res.status(201).json({ success: true, goal });
});

export const listGoals = catchAsync(async (req: Request, res: Response) => {
  const goals = await GoalService.listGoals(req.user!.id);
  res.status(200).json({ success: true, goals });
});

export const getGoal = catchAsync(async (req: Request, res: Response) => {
  const goal = await GoalService.getGoalById(req.params.id, req.user!.id);
  if (!goal) {
    throw new AppError("Goal not found.", 404);
  }
  res.status(200).json({ success: true, goal });
});

export const updateGoal = catchAsync(async (req: Request, res: Response) => {
  const goal = await GoalService.updateGoal(req.params.id, req.body, req.user!.id);
  res.status(200).json({ success: true, goal });
});

export const deleteGoal = catchAsync(async (req: Request, res: Response) => {
  await GoalService.deleteGoal(req.params.id, req.user!.id);
  res.status(200).json({ success: true, message: "Goal deleted successfully." });
});

export const addContribution = catchAsync(async (req: Request, res: Response) => {
  const contribution = await GoalService.addContribution(
    req.params.goalId,
    req.body,
    req.user!.id
  );
  res.status(201).json({ success: true, contribution });
});

export const deleteContribution = catchAsync(async (req: Request, res: Response) => {
  await GoalService.deleteContribution(req.params.id, req.params.goalId, req.user!.id);
  res.status(200).json({ success: true, message: "Contribution deleted successfully." });
});
