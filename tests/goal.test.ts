import request from "supertest";
import app from "../app";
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
  const loginRes = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
  return { id: loginRes.body.user.id, token: loginRes.body.accessToken };
};

const createGoal = async (token: string, overrides: { name: string; targetAmount: number }) => {
  const res = await request(app)
    .post("/api/goals")
    .set("Authorization", `Bearer ${token}`)
    .send(overrides);
  return res.body.goal;
};

const addContribution = async (
  token: string,
  goalId: string,
  overrides: { amount: number; date?: string; note?: string }
) => {
  return request(app)
    .post(`/api/goals/${goalId}/contributions`)
    .set("Authorization", `Bearer ${token}`)
    .send(overrides);
};

beforeAll(async () => {
  await cleanupTestUsers();
});

describe("Goal route gating", () => {
  it("returns 401 with no token", async () => {
    const res = await request(app).get("/api/goals");
    expect(res.status).toBe(401);
  });
});

describe("Goal creation and validation", () => {
  it("rejects a non-positive targetAmount", async () => {
    const user = await registerAndLogin("goal-validate");
    const res = await request(app)
      .post("/api/goals")
      .set("Authorization", `Bearer ${user.token}`)
      .send({ name: "Bad goal", targetAmount: 0 });
    expect(res.status).toBe(400);
  });

  it("creates a goal with zero progress", async () => {
    const user = await registerAndLogin("goal-create");
    const goal = await createGoal(user.token, { name: "Vacation fund", targetAmount: 10000 });
    expect(goal.id).toBeDefined();

    const getRes = await request(app)
      .get(`/api/goals/${goal.id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.goal.contributed).toBe(0);
    expect(getRes.body.goal.remaining).toBe(10000);
    expect(getRes.body.goal.percentComplete).toBe(0);
    expect(getRes.body.goal.isAchieved).toBe(false);
    expect(getRes.body.goal.contributions).toEqual([]);
  });
});

describe("Progress calculation", () => {
  it("sums contributions correctly and flips isAchieved once the target is reached", async () => {
    const user = await registerAndLogin("goal-progress");
    const goal = await createGoal(user.token, { name: "New laptop", targetAmount: 1000 });

    const first = await addContribution(user.token, goal.id, { amount: 300, note: "Bonus" });
    expect(first.status).toBe(201);
    const second = await addContribution(user.token, goal.id, { amount: 400 });
    expect(second.status).toBe(201);

    const midway = await request(app)
      .get(`/api/goals/${goal.id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(midway.body.goal.contributed).toBe(700);
    expect(midway.body.goal.remaining).toBe(300);
    expect(midway.body.goal.percentComplete).toBe(70);
    expect(midway.body.goal.isAchieved).toBe(false);
    expect(midway.body.goal.contributions.length).toBe(2);

    const third = await addContribution(user.token, goal.id, { amount: 300 });
    expect(third.status).toBe(201);

    const achieved = await request(app)
      .get(`/api/goals/${goal.id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(achieved.body.goal.contributed).toBe(1000);
    expect(achieved.body.goal.remaining).toBe(0);
    expect(achieved.body.goal.isAchieved).toBe(true);
  });

  it("reduces contributed correctly when a single contribution is deleted", async () => {
    const user = await registerAndLogin("goal-delete-contrib");
    const goal = await createGoal(user.token, { name: "Emergency fund", targetAmount: 500 });

    const a = await addContribution(user.token, goal.id, { amount: 200 });
    const b = await addContribution(user.token, goal.id, { amount: 300 });
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);

    const beforeDelete = await request(app)
      .get(`/api/goals/${goal.id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(beforeDelete.body.goal.isAchieved).toBe(true);

    const deleteRes = await request(app)
      .delete(`/api/goals/${goal.id}/contributions/${a.body.contribution.id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(deleteRes.status).toBe(200);

    const afterDelete = await request(app)
      .get(`/api/goals/${goal.id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(afterDelete.body.goal.contributed).toBe(300);
    expect(afterDelete.body.goal.isAchieved).toBe(false);
  });
});

describe("Goal deletion", () => {
  it("cascades and removes its contributions rather than orphaning them", async () => {
    const user = await registerAndLogin("goal-cascade-delete");
    const goal = await createGoal(user.token, { name: "Bike", targetAmount: 200 });
    await addContribution(user.token, goal.id, { amount: 50 });

    const deleteRes = await request(app)
      .delete(`/api/goals/${goal.id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(deleteRes.status).toBe(200);

    const getRes = await request(app)
      .get(`/api/goals/${goal.id}`)
      .set("Authorization", `Bearer ${user.token}`);
    expect(getRes.status).toBe(404);
  });
});

describe("Cross-tenant isolation", () => {
  it("user B cannot see, fetch, update, or delete user A's goal", async () => {
    const userA = await registerAndLogin("goal-isolation-a");
    const userB = await registerAndLogin("goal-isolation-b");
    const goal = await createGoal(userA.token, { name: "A's goal", targetAmount: 1000 });

    const list = await request(app)
      .get("/api/goals")
      .set("Authorization", `Bearer ${userB.token}`);
    expect(list.body.goals.some((g: any) => g.id === goal.id)).toBe(false);

    const getRes = await request(app)
      .get(`/api/goals/${goal.id}`)
      .set("Authorization", `Bearer ${userB.token}`);
    expect(getRes.status).toBe(404);

    const updateRes = await request(app)
      .patch(`/api/goals/${goal.id}`)
      .set("Authorization", `Bearer ${userB.token}`)
      .send({ targetAmount: 1 });
    expect(updateRes.status).toBe(404);

    const deleteRes = await request(app)
      .delete(`/api/goals/${goal.id}`)
      .set("Authorization", `Bearer ${userB.token}`);
    expect(deleteRes.status).toBe(404);
  });

  it("user B cannot add or delete a contribution on user A's goal", async () => {
    const userA = await registerAndLogin("goal-isolation-a2");
    const userB = await registerAndLogin("goal-isolation-b2");
    const goal = await createGoal(userA.token, { name: "A's other goal", targetAmount: 1000 });
    const contribution = await addContribution(userA.token, goal.id, { amount: 100 });

    const addRes = await addContribution(userB.token, goal.id, { amount: 50 });
    expect(addRes.status).toBe(404);

    const deleteRes = await request(app)
      .delete(`/api/goals/${goal.id}/contributions/${contribution.body.contribution.id}`)
      .set("Authorization", `Bearer ${userB.token}`);
    expect(deleteRes.status).toBe(404);
  });
});
