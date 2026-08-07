import request from "supertest";
import app from "../app";
import { User } from "../models/user";
import { sendMail } from "../config/mailer";
import { cleanupTestUsers } from "./testCleanup";

const mockedSendMail = sendMail as jest.Mock;

const uniqueEmail = (label: string) =>
  `${label}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;

const extractTokenFromLastEmail = (): string => {
  const html: string = mockedSendMail.mock.calls[mockedSendMail.mock.calls.length - 1][0].html;
  const match = html.match(/href="[^"]*\/(?:verify-email|reset-password)\/([^"]+)"/);
  if (!match) throw new Error("Could not find token in mocked email HTML");
  return match[1];
};

const PASSWORD = "SuperSecret123";

const registerAndLogin = async (label: string): Promise<{ id: string; token: string }> => {
  const email = uniqueEmail(label);
  await request(app)
    .post("/api/auth/register")
    .send({ name: label, email, password: PASSWORD });
  const token = extractTokenFromLastEmail();
  await request(app).get(`/api/auth/verify-email/${token}`);
  const user = await User.findOne({ where: { email } });
  const loginRes = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
  return { id: user!.id, token: loginRes.body.accessToken };
};

const createCategory = async (token: string, name: string, parentId?: string) => {
  const res = await request(app)
    .post("/api/categories")
    .set("Authorization", `Bearer ${token}`)
    .send({ name, parentId });
  return res.body.id as string;
};

const createTransaction = async (
  token: string,
  overrides: { title: string; date: string; amount: number; status: string; categoryId?: string }
) => {
  const res = await request(app)
    .post("/api/transactions")
    .set("Authorization", `Bearer ${token}`)
    .send(overrides);
  return res.body.transaction;
};

// Anchored inside the current calendar month, well clear of both edges, so
// these dates land inside a "monthly" budget's period regardless of what
// day the suite happens to run on.
const now = new Date();
const insideMonthDate = new Date(now.getFullYear(), now.getMonth(), 15).toISOString();
const outsideMonthDate = new Date(now.getFullYear() - 1, 5, 15).toISOString();

beforeAll(async () => {
  await cleanupTestUsers();
});

describe("Budget route gating", () => {
  it("returns 401 with no token", async () => {
    const res = await request(app).get("/api/budgets");
    expect(res.status).toBe(401);
  });
});

describe("Budget creation", () => {
  it("rejects a categoryId that doesn't belong to the caller", async () => {
    const owner = await registerAndLogin("budget-cat-owner");
    const other = await registerAndLogin("budget-cat-other");
    const categoryId = await createCategory(owner.token, "Owner Category");

    const res = await request(app)
      .post("/api/budgets")
      .set("Authorization", `Bearer ${other.token}`)
      .send({ name: "Cross-tenant budget", amount: 1000, period: "monthly", categoryId });
    expect(res.status).toBe(400);
  });

  it("rejects a second active budget for the same category+period, but allows one after deactivating the first", async () => {
    const user = await registerAndLogin("budget-dup");
    const categoryId = await createCategory(user.token, "Groceries");

    const first = await request(app)
      .post("/api/budgets")
      .set("Authorization", `Bearer ${user.token}`)
      .send({ name: "Groceries budget", amount: 5000, period: "monthly", categoryId });
    expect(first.status).toBe(201);

    const duplicate = await request(app)
      .post("/api/budgets")
      .set("Authorization", `Bearer ${user.token}`)
      .send({ name: "Groceries budget again", amount: 3000, period: "monthly", categoryId });
    expect(duplicate.status).toBe(409);

    const deactivate = await request(app)
      .patch(`/api/budgets/${first.body.budget.id}`)
      .set("Authorization", `Bearer ${user.token}`)
      .send({ isActive: false });
    expect(deactivate.status).toBe(200);

    const retry = await request(app)
      .post("/api/budgets")
      .set("Authorization", `Bearer ${user.token}`)
      .send({ name: "Groceries budget retry", amount: 3000, period: "monthly", categoryId });
    expect(retry.status).toBe(201);
  });

  it("allows creating an inactive budget for the same category+period as an existing active one", async () => {
    const user = await registerAndLogin("budget-dup-inactive");
    const categoryId = await createCategory(user.token, "Rent");

    const active = await request(app)
      .post("/api/budgets")
      .set("Authorization", `Bearer ${user.token}`)
      .send({ name: "Rent budget", amount: 20000, period: "monthly", categoryId });
    expect(active.status).toBe(201);

    // Creating a second budget for the same category+period is only a
    // conflict if the new one is also active — an inactive (e.g. paused
    // template) row can't violate the "one active budget" invariant.
    const inactive = await request(app)
      .post("/api/budgets")
      .set("Authorization", `Bearer ${user.token}`)
      .send({
        name: "Rent budget (paused draft)",
        amount: 15000,
        period: "monthly",
        categoryId,
        isActive: false,
      });
    expect(inactive.status).toBe(201);
  });
});

describe("Progress calculation", () => {
  it("sums only completed/pending transactions inside the current month for the budget's category", async () => {
    const user = await registerAndLogin("budget-progress");
    const categoryId = await createCategory(user.token, "Dining");
    const otherCategoryId = await createCategory(user.token, "Travel");

    await createTransaction(user.token, {
      title: "Inside, completed",
      date: insideMonthDate,
      amount: 100,
      status: "completed",
      categoryId,
    });
    await createTransaction(user.token, {
      title: "Inside, pending",
      date: insideMonthDate,
      amount: 50,
      status: "pending",
      categoryId,
    });
    await createTransaction(user.token, {
      title: "Inside, later (excluded)",
      date: insideMonthDate,
      amount: 999,
      status: "later",
      categoryId,
    });
    await createTransaction(user.token, {
      title: "Outside month (excluded)",
      date: outsideMonthDate,
      amount: 999,
      status: "completed",
      categoryId,
    });
    await createTransaction(user.token, {
      title: "Different category (excluded)",
      date: insideMonthDate,
      amount: 999,
      status: "completed",
      categoryId: otherCategoryId,
    });

    const budgetRes = await request(app)
      .post("/api/budgets")
      .set("Authorization", `Bearer ${user.token}`)
      .send({ name: "Dining budget", amount: 1000, period: "monthly", categoryId });
    expect(budgetRes.status).toBe(201);

    const getRes = await request(app)
      .get(`/api/budgets/${budgetRes.body.budget.id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.budget.spent).toBe(150);
    expect(getRes.body.budget.remaining).toBe(850);
    expect(getRes.body.budget.percentUsed).toBe(15);
  });

  it("a parent-category budget includes spending from its subcategories", async () => {
    const user = await registerAndLogin("budget-parent");
    const parentId = await createCategory(user.token, "Family");
    const childId = await createCategory(user.token, "Family - Kids", parentId);

    await createTransaction(user.token, {
      title: "Parent category spend",
      date: insideMonthDate,
      amount: 200,
      status: "completed",
      categoryId: parentId,
    });
    await createTransaction(user.token, {
      title: "Subcategory spend",
      date: insideMonthDate,
      amount: 75,
      status: "completed",
      categoryId: childId,
    });

    const budgetRes = await request(app)
      .post("/api/budgets")
      .set("Authorization", `Bearer ${user.token}`)
      .send({ name: "Family budget", amount: 1000, period: "monthly", categoryId: parentId });
    expect(budgetRes.status).toBe(201);

    const getRes = await request(app)
      .get(`/api/budgets/${budgetRes.body.budget.id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.budget.spent).toBe(275);
  });
});

describe("Category delete guard", () => {
  it("rejects deleting a category referenced by an active budget", async () => {
    const user = await registerAndLogin("budget-delete-guard");
    const categoryId = await createCategory(user.token, "Rent");
    const budgetRes = await request(app)
      .post("/api/budgets")
      .set("Authorization", `Bearer ${user.token}`)
      .send({ name: "Rent budget", amount: 20000, period: "monthly", categoryId });
    expect(budgetRes.status).toBe(201);

    const deleteRes = await request(app)
      .delete(`/api/categories/${categoryId}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(deleteRes.status).toBe(400);
  });
});

describe("Cross-tenant isolation", () => {
  it("user B cannot see, fetch, update, or delete user A's budget", async () => {
    const userA = await registerAndLogin("budget-isolation-a");
    const userB = await registerAndLogin("budget-isolation-b");
    const categoryId = await createCategory(userA.token, "A's category");

    const budgetRes = await request(app)
      .post("/api/budgets")
      .set("Authorization", `Bearer ${userA.token}`)
      .send({ name: "A's budget", amount: 1000, period: "monthly", categoryId });
    const budgetId = budgetRes.body.budget.id;

    const list = await request(app)
      .get("/api/budgets")
      .set("Authorization", `Bearer ${userB.token}`);
    expect(list.body.budgets.some((b: any) => b.id === budgetId)).toBe(false);

    const getRes = await request(app)
      .get(`/api/budgets/${budgetId}`)
      .set("Authorization", `Bearer ${userB.token}`);
    expect(getRes.status).toBe(404);

    const updateRes = await request(app)
      .patch(`/api/budgets/${budgetId}`)
      .set("Authorization", `Bearer ${userB.token}`)
      .send({ amount: 1 });
    expect(updateRes.status).toBe(404);

    const deleteRes = await request(app)
      .delete(`/api/budgets/${budgetId}`)
      .set("Authorization", `Bearer ${userB.token}`);
    expect(deleteRes.status).toBe(404);
  });

  it("user B cannot create a budget scoped to user A's category", async () => {
    const userA = await registerAndLogin("budget-isolation-a2");
    const userB = await registerAndLogin("budget-isolation-b2");
    const categoryId = await createCategory(userA.token, "A's other category");

    const res = await request(app)
      .post("/api/budgets")
      .set("Authorization", `Bearer ${userB.token}`)
      .send({ name: "B's budget", amount: 1000, period: "monthly", categoryId });
    expect(res.status).toBe(400);
  });
});
