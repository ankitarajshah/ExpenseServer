// Clears and reseeds one user's data with a realistic, internally-consistent
// demo dataset (accounts, categories, transactions, budgets, goals +
// contributions) — so Dashboard/Budgets/Goals/All Transactions all have real
// rows to render against instead of empty states. Budget/Goal progress isn't
// seeded directly; it's computed server-side from these rows, same as any
// real user's data.
//
// Safe to rerun: always clears the target user's existing data first, same
// "one-off, manually-run escape hatch" pattern as scripts/promoteToAdmin.ts
// and scripts/backfillUserId.ts. Never touches any other user's data.
//
// Run via: npx ts-node scripts/seedDemoData.ts
// Env overrides: SEED_DEMO_EMAIL, SEED_DEMO_NAME, SEED_DEMO_PASSWORD
import bcrypt from "bcrypt";
import sequelize from "../config/sequelize";
import {
  initModels,
  User,
  Account,
  Category,
  Transaction,
  TransactionTag,
  Budget,
  Goal,
  GoalContribution,
} from "../models";

const EMAIL = process.env.SEED_DEMO_EMAIL || "demo@dailyexp.local";
const NAME = process.env.SEED_DEMO_NAME || "Demo User";
const PASSWORD = process.env.SEED_DEMO_PASSWORD || "DemoPass123!";
const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || "10", 10);

// `monthsBack` may be negative to land on a future month (used for goal
// target dates). Clamped to day 28 so it never overflows into the wrong
// month regardless of which month it lands on.
const monthsAgoOn = (monthsBack: number, day: number): Date => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(1);
  d.setMonth(d.getMonth() - monthsBack);
  d.setDate(Math.min(day, 28));
  return d;
};

const main = async () => {
  initModels(sequelize);

  let user = await User.findOne({ where: { email: EMAIL } });
  if (!user) {
    const passwordHash = await bcrypt.hash(PASSWORD, SALT_ROUNDS);
    user = await User.create({
      name: NAME,
      email: EMAIL,
      passwordHash,
      isEmailVerified: true,
      role: "user",
    } as any);
    console.log(`Created demo user ${EMAIL} (${user.id}).`);
  } else {
    console.log(`Reusing existing demo user ${EMAIL} (${user.id}).`);
  }
  const userId = user.id;

  console.log("Clearing this user's existing data...");
  const txIds = (await Transaction.findAll({ where: { userId }, attributes: ["id"] })).map(
    (t) => t.id
  );
  if (txIds.length) {
    await TransactionTag.destroy({ where: { transactionId: txIds } });
  }
  const goalIds = (await Goal.findAll({ where: { userId }, attributes: ["id"] })).map((g) => g.id);
  if (goalIds.length) {
    await GoalContribution.destroy({ where: { goalId: goalIds } });
  }
  await Goal.destroy({ where: { userId } });
  await Budget.destroy({ where: { userId } });
  await Transaction.destroy({ where: { userId } });
  await Category.destroy({ where: { userId } });
  await Account.destroy({ where: { userId } });

  console.log("Seeding accounts...");
  const checking = await Account.create({ name: "Checking", accNumber: "1001", userId } as any);
  const savings = await Account.create({ name: "Savings", accNumber: "1002", userId } as any);
  const creditCard = await Account.create({ name: "Credit Card", accNumber: "1003", userId } as any);

  console.log("Seeding categories...");
  const categoryNames = [
    "Groceries",
    "Rent",
    "Transportation",
    "Dining Out",
    "Entertainment",
    "Utilities",
  ];
  const categories: Record<string, Category> = {};
  for (const name of categoryNames) {
    categories[name] = await Category.create({ name, level: 1, userId } as any);
  }

  console.log("Seeding transactions...");
  const MONTHS_OF_HISTORY = 4; // + current month = 5 months, enough for the Money Flow chart
  let created = 0;
  const addTx = async (data: {
    title: string;
    amount: number;
    date: Date;
    transactionType: "Credit" | "Debit";
    status: "completed" | "pending" | "later";
    categoryId?: string;
    accountId: string;
  }) => {
    await Transaction.create({ ...data, userId } as any);
    created++;
  };

  for (let m = MONTHS_OF_HISTORY; m >= 0; m--) {
    const isCurrent = m === 0;

    await addTx({
      title: "Salary",
      amount: 3200,
      date: monthsAgoOn(m, 1),
      transactionType: "Credit",
      status: "completed",
      accountId: checking.id,
    });
    await addTx({
      title: "Rent",
      amount: 1200,
      date: monthsAgoOn(m, 2),
      transactionType: "Debit",
      status: "completed",
      categoryId: categories["Rent"].id,
      accountId: checking.id,
    });
    await addTx({
      title: "Electric bill",
      amount: 65 + m * 3,
      date: monthsAgoOn(m, 7),
      transactionType: "Debit",
      status: "completed",
      categoryId: categories["Utilities"].id,
      accountId: checking.id,
    });
    await addTx({
      title: "Water bill",
      amount: 32,
      date: monthsAgoOn(m, 9),
      transactionType: "Debit",
      status: isCurrent ? "pending" : "completed",
      categoryId: categories["Utilities"].id,
      accountId: checking.id,
    });

    const groceryRuns: Array<[number, number, string]> = [
      [5, 92, "Grocery run"],
      [12, 78, "Grocery run 2"],
      [19, 64, "Grocery run 3"],
    ];
    for (const [day, amount, title] of groceryRuns) {
      await addTx({
        title,
        amount,
        date: monthsAgoOn(m, day),
        transactionType: "Debit",
        status: "completed",
        categoryId: categories["Groceries"].id,
        accountId: checking.id,
      });
    }

    await addTx({
      title: "Gas",
      amount: 45,
      date: monthsAgoOn(m, 14),
      transactionType: "Debit",
      status: "completed",
      categoryId: categories["Transportation"].id,
      accountId: creditCard.id,
    });
    await addTx({
      title: "Dinner out",
      amount: 58,
      date: monthsAgoOn(m, 16),
      transactionType: "Debit",
      status: "completed",
      categoryId: categories["Dining Out"].id,
      accountId: creditCard.id,
    });
    await addTx({
      title: "Movie night",
      amount: 28,
      date: monthsAgoOn(m, 20),
      transactionType: "Debit",
      status: "completed",
      categoryId: categories["Entertainment"].id,
      accountId: creditCard.id,
    });

    if (isCurrent) {
      await addTx({
        title: "Concert tickets",
        amount: 120,
        date: monthsAgoOn(m, 22),
        transactionType: "Debit",
        status: "later",
        categoryId: categories["Entertainment"].id,
        accountId: creditCard.id,
      });
      await addTx({
        title: "Freelance gig",
        amount: 450,
        date: monthsAgoOn(m, 24),
        transactionType: "Credit",
        status: "completed",
        accountId: savings.id,
      });
    }
  }
  console.log(`  created ${created} transactions.`);

  console.log("Seeding budgets...");
  await Budget.create({
    name: "Groceries budget",
    amount: 400,
    period: "monthly",
    categoryId: categories["Groceries"].id,
    isActive: true,
    userId,
  } as any);
  await Budget.create({
    name: "Dining Out budget",
    amount: 150,
    period: "monthly",
    categoryId: categories["Dining Out"].id,
    isActive: true,
    userId,
  } as any);
  await Budget.create({
    name: "Transportation budget",
    amount: 100,
    period: "monthly",
    categoryId: categories["Transportation"].id,
    isActive: true,
    userId,
  } as any);

  console.log("Seeding goals + contributions...");
  const emergencyFund = await Goal.create({
    name: "Emergency Fund",
    targetAmount: 5000,
    targetDate: monthsAgoOn(-4, 31),
    isActive: true,
    userId,
  } as any);
  const vacationFund = await Goal.create({
    name: "Vacation Fund",
    targetAmount: 2000,
    targetDate: monthsAgoOn(-3, 15),
    isActive: true,
    userId,
  } as any);
  const laptopFund = await Goal.create({
    name: "New Laptop",
    targetAmount: 1500,
    targetDate: monthsAgoOn(-2, 1),
    isActive: true,
    userId,
  } as any);

  await GoalContribution.create({
    goalId: emergencyFund.id,
    userId,
    amount: 1200,
    date: monthsAgoOn(3, 15),
  } as any);
  await GoalContribution.create({
    goalId: emergencyFund.id,
    userId,
    amount: 700,
    date: monthsAgoOn(1, 15),
  } as any);
  await GoalContribution.create({
    goalId: vacationFund.id,
    userId,
    amount: 250,
    date: monthsAgoOn(1, 20),
  } as any);
  await GoalContribution.create({
    goalId: laptopFund.id,
    userId,
    amount: 300,
    date: monthsAgoOn(0, 5),
  } as any);

  console.log("Done.");
  console.log(`Log in with: ${EMAIL} / ${PASSWORD}`);
};

main()
  .then(() => sequelize.close())
  .catch(async (error) => {
    console.error("seedDemoData failed:", error);
    await sequelize.close();
    process.exit(1);
  });
