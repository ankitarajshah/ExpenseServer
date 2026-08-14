import { Op, Transaction as DbTransaction } from "sequelize";
import { Budget, BudgetPeriod } from "../models/budget";
import { Category, Transaction, User } from "../models";
import { AppError } from "../utils/AppError";
import sequelize from "../config/sequelize";
import * as CategoryService from "./categoryService";

interface BudgetInput {
  name: string;
  amount: number;
  period: BudgetPeriod;
  categoryId?: string | null;
  isActive?: boolean;
}

// Calendar-aligned period boundaries — monthly = 1st to end of the calendar
// month, yearly = Jan 1–Dec 31, weekly = Monday–Sunday. No custom reset-day
// support (e.g. "resets on the 5th") — deferred, not needed for v1.
const getPeriodBounds = (
  period: BudgetPeriod,
  referenceDate: Date
): { start: Date; end: Date } => {
  const d = new Date(referenceDate);
  d.setHours(0, 0, 0, 0);

  if (period === "monthly") {
    return {
      start: new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0),
      end: new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999),
    };
  }

  if (period === "yearly") {
    return {
      start: new Date(d.getFullYear(), 0, 1, 0, 0, 0, 0),
      end: new Date(d.getFullYear(), 11, 31, 23, 59, 59, 999),
    };
  }

  // weekly — ISO week, Monday through Sunday.
  const day = d.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(d);
  start.setDate(d.getDate() + diffToMonday);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
};

// `completed`/`pending` transactions count as spent; `later` is explicitly
// deferred/not-yet-committed (that's the whole point of the existing
// "Later" tab), so it shouldn't count against a cap yet. A category-scoped
// budget aggregates its subcategories too (getDescendantCategoryIds), not
// just transactions tagged with that exact category id.
const calculateProgress = async (
  budget: Budget,
  userId: string,
  referenceDate: Date
) => {
  const { start, end } = getPeriodBounds(budget.period, referenceDate);

  const where: Record<string, unknown> = {
    userId,
    date: { [Op.between]: [start, end] },
    status: { [Op.in]: ["completed", "pending"] },
    // A budget tracks spending, not cash flow — without this, an income
    // (Credit) transaction recorded under a budgeted category (a refund, a
    // paycheck) got summed straight into "spent" alongside real expenses.
    // Excluding "Credit" rather than requiring exactly "Debit": transactionType
    // is optional (only required client-side when a person is attached), so
    // an ordinary untyped expense — the common case — has to still count.
    [Op.or]: [{ transactionType: { [Op.ne]: "Credit" } }, { transactionType: null }],
  };

  if (budget.categoryId) {
    const categoryIds = await CategoryService.getDescendantCategoryIds(
      budget.categoryId,
      userId
    );
    where.categoryId = { [Op.in]: categoryIds };
  }

  const spent = (await Transaction.sum("amount", { where })) || 0;
  const remaining = budget.amount - spent;
  const percentUsed =
    budget.amount > 0 ? Math.round((spent / budget.amount) * 10000) / 100 : 0;

  return { periodStart: start, periodEnd: end, spent, remaining, percentUsed };
};

const withProgress = async (
  budget: Budget,
  userId: string,
  referenceDate: Date
) => ({
  ...budget.toJSON(),
  ...(await calculateProgress(budget, userId, referenceDate)),
});

const assertCategoryOwnership = async (categoryId: string, userId: string) => {
  const category = await Category.findOne({ where: { id: categoryId, userId } });
  if (!category) {
    throw new AppError("Category not found.", 400);
  }
};

// Only one ACTIVE budget per (category-or-overall, period) at a time — a
// user can still deactivate an old one and create a fresh one for the same
// category+period. Checked at the application level, not a DB constraint:
// MySQL unique indexes treat every NULL as distinct, so a plain composite
// unique index can't express "only one NULL-category budget per period."
const assertNoActiveDuplicate = async (
  userId: string,
  period: BudgetPeriod,
  categoryId: string | null | undefined,
  excludeId: string | undefined,
  transaction: DbTransaction
) => {
  const where: Record<string, unknown> = {
    userId,
    period,
    categoryId: categoryId ?? null,
    isActive: true,
  };
  if (excludeId) {
    where.id = { [Op.ne]: excludeId };
  }

  const existing = await Budget.findOne({ where, transaction });
  if (existing) {
    throw new AppError(
      "An active budget already exists for this category and period.",
      409
    );
  }
};

export const createBudget = async (data: BudgetInput, userId: string) => {
  if (data.categoryId) {
    await assertCategoryOwnership(data.categoryId, userId);
  }

  const isActive = data.isActive ?? true;

  // Locking the caller's own User row for the duration of the check+create
  // serializes concurrent budget mutations for this user — without it, two
  // near-simultaneous requests (double-submit, client retry, two tabs) could
  // both pass the "no active duplicate" check before either write commits,
  // since there's no DB constraint backing the rule (see the comment above
  // assertNoActiveDuplicate).
  return sequelize.transaction(async (transaction) => {
    await User.findByPk(userId, { transaction, lock: transaction.LOCK.UPDATE });

    if (isActive) {
      await assertNoActiveDuplicate(userId, data.period, data.categoryId, undefined, transaction);
    }

    return Budget.create(
      {
        userId,
        name: data.name,
        amount: data.amount,
        period: data.period,
        categoryId: data.categoryId ?? null,
        isActive,
      },
      { transaction }
    );
  });
};

export const listBudgets = async (userId: string, referenceDate: Date = new Date()) => {
  const budgets = await Budget.findAll({
    where: { userId },
    order: [["createdAt", "DESC"]],
  });
  return Promise.all(budgets.map((budget) => withProgress(budget, userId, referenceDate)));
};

export const getBudgetById = async (
  id: string,
  userId: string,
  referenceDate: Date = new Date()
) => {
  const budget = await Budget.findOne({ where: { id, userId } });
  if (!budget) {
    return null;
  }
  return withProgress(budget, userId, referenceDate);
};

export const updateBudget = async (
  id: string,
  data: Partial<BudgetInput>,
  userId: string
) => {
  if (data.categoryId) {
    await assertCategoryOwnership(data.categoryId, userId);
  }

  // Same per-user row lock as createBudget — closes the same TOCTOU race
  // for reactivating a budget (or switching one to a category+period that
  // now collides with another active budget) concurrently with another
  // create/update for the same user.
  return sequelize.transaction(async (transaction) => {
    await User.findByPk(userId, { transaction, lock: transaction.LOCK.UPDATE });

    const budget = await Budget.findOne({ where: { id, userId }, transaction });
    if (!budget) {
      throw new AppError("Budget not found.", 404);
    }

    const nextCategoryId = data.categoryId !== undefined ? data.categoryId : budget.categoryId;
    const nextPeriod = data.period ?? budget.period;
    const nextIsActive = data.isActive !== undefined ? data.isActive : budget.isActive;

    // Only re-check the uniqueness rule if the resulting row would actually
    // be an active budget on this category+period — no point rejecting a
    // no-op or a deactivation against "itself."
    if (nextIsActive) {
      await assertNoActiveDuplicate(userId, nextPeriod, nextCategoryId, id, transaction);
    }

    await budget.update(data, { transaction });
    return budget;
  });
};

export const deleteBudget = async (id: string, userId: string) => {
  const budget = await Budget.findOne({ where: { id, userId } });
  if (!budget) {
    throw new AppError("Budget not found.", 404);
  }
  await budget.destroy();
};
