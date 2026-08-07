import { Goal, GoalContribution } from "../models";
import { AppError } from "../utils/AppError";

interface GoalInput {
  name: string;
  targetAmount: number;
  targetDate?: string | null;
  isActive?: boolean;
}

interface ContributionInput {
  amount: number;
  date?: string;
  note?: string | null;
}

// Progress is always derived from the contribution log, never stored — see
// the design note in the plan: this is what makes it genuinely auditable
// (the total can never drift from its contributions).
const calculateProgress = async (goal: Goal, userId: string) => {
  const contributed = (await GoalContribution.sum("amount", {
    where: { goalId: goal.id, userId },
  })) || 0;
  const remaining = Math.max(goal.targetAmount - contributed, 0);
  const percentComplete =
    goal.targetAmount > 0 ? Math.round((contributed / goal.targetAmount) * 10000) / 100 : 0;
  const isAchieved = contributed >= goal.targetAmount;

  return { contributed, remaining, percentComplete, isAchieved };
};

const withProgress = async (goal: Goal, userId: string) => ({
  ...goal.toJSON(),
  ...(await calculateProgress(goal, userId)),
});

const assertGoalOwnership = async (goalId: string, userId: string): Promise<Goal> => {
  const goal = await Goal.findOne({ where: { id: goalId, userId } });
  if (!goal) {
    throw new AppError("Goal not found.", 404);
  }
  return goal;
};

export const createGoal = async (data: GoalInput, userId: string) => {
  return Goal.create({
    userId,
    name: data.name,
    targetAmount: data.targetAmount,
    targetDate: data.targetDate ? new Date(data.targetDate) : null,
    isActive: data.isActive ?? true,
  });
};

export const listGoals = async (userId: string) => {
  const goals = await Goal.findAll({ where: { userId }, order: [["createdAt", "DESC"]] });
  return Promise.all(goals.map((goal) => withProgress(goal, userId)));
};

export const getGoalById = async (id: string, userId: string) => {
  const goal = await Goal.findOne({ where: { id, userId } });
  if (!goal) {
    return null;
  }
  const contributions = await GoalContribution.findAll({
    where: { goalId: id, userId },
    order: [["date", "DESC"]],
  });
  return { ...(await withProgress(goal, userId)), contributions };
};

export const updateGoal = async (id: string, data: Partial<GoalInput>, userId: string) => {
  const goal = await assertGoalOwnership(id, userId);

  const updateData: Record<string, unknown> = { ...data };
  if (data.targetDate !== undefined) {
    updateData.targetDate = data.targetDate ? new Date(data.targetDate) : null;
  }

  await goal.update(updateData);
  return goal;
};

export const deleteGoal = async (id: string, userId: string) => {
  const goal = await assertGoalOwnership(id, userId);
  // GoalContributions.goalId is ON DELETE CASCADE — its contribution log has
  // no meaning independent of the goal, unlike Budget's relationship to
  // Category, so no separate "used elsewhere" guard is needed here.
  await goal.destroy();
};

export const addContribution = async (
  goalId: string,
  data: ContributionInput,
  userId: string
) => {
  await assertGoalOwnership(goalId, userId);

  return GoalContribution.create({
    goalId,
    userId,
    amount: data.amount,
    date: data.date ? new Date(data.date) : new Date(),
    note: data.note ?? null,
  });
};

export const deleteContribution = async (id: string, goalId: string, userId: string) => {
  const contribution = await GoalContribution.findOne({ where: { id, goalId, userId } });
  if (!contribution) {
    throw new AppError("Contribution not found.", 404);
  }
  await contribution.destroy();
};
