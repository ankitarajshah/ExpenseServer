import request from "supertest";
import app from "../app";
import { User } from "../models/user";
import { RefreshToken } from "../models/refreshtoken";
import { sendMail } from "../config/mailer";

const mockedSendMail = sendMail as jest.Mock;

const uniqueEmail = (label: string) =>
  `${label}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;

const extractTokenFromLastEmail = (): string => {
  const html: string = mockedSendMail.mock.calls[mockedSendMail.mock.calls.length - 1][0].html;
  const match = html.match(/href="[^"]*\/(?:verify-email|reset-password)\/([^"]+)"/);
  if (!match) throw new Error("Could not find token in mocked email HTML");
  return match[1];
};

const registerAndLogin = async (label: string): Promise<string> => {
  const email = uniqueEmail(label);
  const password = "SuperSecret123";
  await request(app)
    .post("/api/auth/register")
    .send({ name: label, email, password });
  const token = extractTokenFromLastEmail();
  await request(app).get(`/api/auth/verify-email/${token}`);
  const login = await request(app).post("/api/auth/login").send({ email, password });
  return login.body.accessToken;
};

beforeAll(async () => {
  // Same "clean up before, not after" reasoning as tests/auth.test.ts —
  // sidesteps cross-file afterAll ordering with tests/setup.ts closing the
  // shared Sequelize connection.
  const users = await User.findAll({ where: {} });
  const testUsers = users.filter((u) => u.email.endsWith("@example.com"));
  for (const user of testUsers) {
    await RefreshToken.destroy({ where: { userId: user.id } });
    await user.destroy();
  }
});

describe("Route gating", () => {
  it.each([
    ["/api/accounts"],
    ["/api/categories"],
    ["/api/persons"],
    ["/api/tags"],
    ["/api/transactions"],
  ])("GET %s returns 401 with no token", async (url) => {
    const res = await request(app).get(url);
    expect(res.status).toBe(401);
  });
});

describe("Cross-tenant isolation", () => {
  it("user B cannot see, fetch, or link to user A's data", async () => {
    const tokenA = await registerAndLogin("tenantA");
    const tokenB = await registerAndLogin("tenantB");

    const account = await request(app)
      .post("/api/accounts")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ name: "A's account", accNumber: `ACC-${Date.now()}` });
    expect(account.status).toBe(201);

    const category = await request(app)
      .post("/api/categories")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ name: "A's category" });
    expect(category.status).toBe(201);

    const tag = await request(app)
      .post("/api/tags")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ title: "A's tag" });
    expect(tag.status).toBe(201);

    const person = await request(app)
      .post("/api/persons")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ name: "A's person" });
    expect(person.status).toBe(201);

    const transaction = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ title: "A's transaction", date: "2026-01-01", status: "pending" });
    expect(transaction.status).toBe(201);

    // B's lists are empty — not an error, not A's data.
    const bAccounts = await request(app)
      .get("/api/accounts")
      .set("Authorization", `Bearer ${tokenB}`);
    expect(bAccounts.body).toEqual([]);

    const bCategories = await request(app)
      .get("/api/categories")
      .set("Authorization", `Bearer ${tokenB}`);
    expect(bCategories.body).toEqual([]);

    const bTags = await request(app)
      .get("/api/tags")
      .set("Authorization", `Bearer ${tokenB}`);
    expect(bTags.body).toEqual([]);

    const bPersons = await request(app)
      .get("/api/persons")
      .set("Authorization", `Bearer ${tokenB}`);
    expect(bPersons.body).toEqual([]);

    const bTransactions = await request(app)
      .get("/api/transactions?status=all&page=1&limit=10")
      .set("Authorization", `Bearer ${tokenB}`);
    expect(bTransactions.body.result.transactions).toEqual([]);

    // B cannot fetch A's records by id — 404, not a leaked existence signal.
    const bGetTransaction = await request(app)
      .get(`/api/transactions/${transaction.body.transaction.id}`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(bGetTransaction.status).toBe(404);

    const bGetCategory = await request(app)
      .get(`/api/categories/${category.body.id}`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(bGetCategory.status).toBe(404);

    // B cannot create a transaction that references A's account/category/person.
    const bCreateTransactionWithAAccount = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({
        title: "B's sneaky transaction",
        date: "2026-01-01",
        status: "pending",
        accountId: account.body.id,
      });
    expect(bCreateTransactionWithAAccount.status).toBe(400);

    const bCreateTransactionWithACategory = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({
        title: "B's sneaky transaction",
        date: "2026-01-01",
        status: "pending",
        categoryId: category.body.id,
      });
    expect(bCreateTransactionWithACategory.status).toBe(400);

    // B cannot attach A's tag id to their own transaction — the tag is
    // silently dropped rather than linked (see upsertTransactionTag).
    const bCreateTransactionWithATag = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({
        title: "B's transaction with a smuggled tag",
        date: "2026-01-01",
        status: "pending",
        tags: [{ value: tag.body.id, label: "A's tag", id: tag.body.id }],
      });
    expect(bCreateTransactionWithATag.status).toBe(201);
    const bTransactionFetched = await request(app)
      .get(`/api/transactions/${bCreateTransactionWithATag.body.transaction.id}`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(bTransactionFetched.body.transaction.tags).toEqual([]);

    // B cannot create a category whose parent is A's category — rejected
    // the same way as a genuinely nonexistent parent, not a distinct
    // "forbidden" message that would confirm the id belongs to someone else.
    const bCreateChildOfACategory = await request(app)
      .post("/api/categories")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ name: "B's child", parentId: category.body.id });
    expect(bCreateChildOfACategory.status).toBe(400);
    expect(bCreateChildOfACategory.body.message).toMatch(/not found/i);

    // A's data is still all there and unaffected by any of B's attempts.
    const aTransactions = await request(app)
      .get("/api/transactions?status=all&page=1&limit=10")
      .set("Authorization", `Bearer ${tokenA}`);
    expect(aTransactions.body.result.transactions).toHaveLength(1);
  });
});
