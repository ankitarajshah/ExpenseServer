import request from "supertest";
import app from "../app";
import { User } from "../models/user";
import { RefreshToken } from "../models/refreshtoken";
import { sendMail } from "../config/mailer";

const mockedSendMail = sendMail as jest.Mock;

const uniqueEmail = (label: string) => `${label}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;

const extractTokenFromLastEmail = (): string => {
  const html: string = mockedSendMail.mock.calls[mockedSendMail.mock.calls.length - 1][0].html;
  const match = html.match(/href="[^"]*\/(?:verify-email|reset-password)\/([^"]+)"/);
  if (!match) throw new Error("Could not find token in mocked email HTML");
  return match[1];
};

const registerAndVerify = async (email: string, password = "SuperSecret123") => {
  await request(app)
    .post("/api/auth/register")
    .send({ name: "Test User", email, password });
  const token = extractTokenFromLastEmail();
  await request(app).get(`/api/auth/verify-email/${token}`);
  return password;
};

beforeAll(async () => {
  // Clean up any leftover fixtures from a previous run instead of tearing
  // down in afterAll — this test DB only ever holds these fixtures, and
  // cleaning up "before" sidesteps having to reason about hook-ordering
  // between this file's afterAll and tests/setup.ts's afterAll (which
  // closes the shared Sequelize connection).
  const users = await User.findAll({ where: {} });
  const testUsers = users.filter((u) => u.email.endsWith("@example.com"));
  for (const user of testUsers) {
    await RefreshToken.destroy({ where: { userId: user.id } });
    await user.destroy();
  }
});

describe("POST /api/auth/register", () => {
  it("registers successfully and never returns the password hash", async () => {
    const email = uniqueEmail("register");
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "New User", email, password: "SuperSecret123" });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe(email);
    expect(res.body.user.isEmailVerified).toBe(false);
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(mockedSendMail).toHaveBeenCalledWith(
      expect.objectContaining({ to: email, subject: expect.stringContaining("Verify") })
    );
  });

  it("rejects a duplicate email with 409", async () => {
    const email = uniqueEmail("dup");
    await request(app).post("/api/auth/register").send({ name: "A", email, password: "SuperSecret123" });

    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "B", email, password: "AnotherPassword123" });

    expect(res.status).toBe(409);
  });

  it("rejects a password under 8 characters with 400", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "A", email: uniqueEmail("weak"), password: "short" });
    expect(res.status).toBe(400);
  });

  it("rejects an invalid email format with 400", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "A", email: "not-an-email", password: "SuperSecret123" });
    expect(res.status).toBe(400);
  });

  it("handles two concurrent registrations with the same email as one 201 and one 409, never a 500", async () => {
    const email = uniqueEmail("concurrent-dup");
    const [a, b] = await Promise.all([
      request(app).post("/api/auth/register").send({ name: "A", email, password: "SuperSecret123" }),
      request(app).post("/api/auth/register").send({ name: "B", email, password: "AnotherPassword123" }),
    ]);

    const statuses = [a.status, b.status].sort();
    expect(statuses).toEqual([201, 409]);
  });
});

describe("GET /api/auth/verify-email/:token", () => {
  it("marks the account verified with a valid token", async () => {
    const email = uniqueEmail("verify");
    await request(app).post("/api/auth/register").send({ name: "A", email, password: "SuperSecret123" });
    const token = extractTokenFromLastEmail();

    const res = await request(app).get(`/api/auth/verify-email/${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.isEmailVerified).toBe(true);
  });

  it("rejects a garbage token with 400", async () => {
    const res = await request(app).get("/api/auth/verify-email/not-a-real-token");
    expect(res.status).toBe(400);
  });
});

describe("POST /api/auth/login", () => {
  it("rejects a wrong password with 401", async () => {
    const email = uniqueEmail("wrongpw");
    await registerAndVerify(email);

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email, password: "TotallyWrongPassword" });
    expect(res.status).toBe(401);
  });

  it("logs in with the correct password and sets a refreshToken cookie", async () => {
    const email = uniqueEmail("login");
    const password = await registerAndVerify(email);

    const res = await request(app).post("/api/auth/login").send({ email, password });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.headers["set-cookie"]?.[0]).toMatch(/^refreshToken=/);
  });

  it("rejects an unverified account with 403, even with the correct password", async () => {
    const email = uniqueEmail("unverified");
    const password = "SuperSecret123";
    await request(app).post("/api/auth/register").send({ name: "A", email, password });

    const res = await request(app).post("/api/auth/login").send({ email, password });
    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/verify your email/i);
  });
});

describe("Refresh rotation and reuse detection", () => {
  it("rotates the refresh token on each call", async () => {
    const email = uniqueEmail("rotate");
    const password = await registerAndVerify(email);
    const agent = request.agent(app);

    await agent.post("/api/auth/login").send({ email, password });
    const first = await agent.post("/api/auth/refresh");
    expect(first.status).toBe(200);
    const firstCookie = first.headers["set-cookie"][0];

    const second = await agent.post("/api/auth/refresh");
    expect(second.status).toBe(200);
    const secondCookie = second.headers["set-cookie"][0];

    expect(secondCookie).not.toBe(firstCookie);
  });

  it("treats reuse of an already-rotated token as compromise and revokes every session", async () => {
    const email = uniqueEmail("reuse");
    const password = await registerAndVerify(email);
    const agent = request.agent(app);

    const login = await agent.post("/api/auth/login").send({ email, password });
    const staleCookie = login.headers["set-cookie"][0];

    // Rotate once (the agent's jar now holds the NEW token).
    await agent.post("/api/auth/refresh");

    // Replay the pre-rotation cookie — this must fail...
    const reused = await request(app).post("/api/auth/refresh").set("Cookie", staleCookie);
    expect(reused.status).toBe(401);
    expect(reused.body.message).toMatch(/invalidated/i);

    // ...and the legitimately-rotated token must ALSO be dead now.
    const afterReuse = await agent.post("/api/auth/refresh");
    expect(afterReuse.status).toBe(401);
  });

  it("never lets two truly concurrent refreshes with the same token both succeed, and invalidates the whole family", async () => {
    const email = uniqueEmail("concurrent-refresh");
    const password = await registerAndVerify(email);
    const agent = request.agent(app);
    await agent.post("/api/auth/login").send({ email, password });

    const [a, b] = await Promise.all([
      agent.post("/api/auth/refresh"),
      agent.post("/api/auth/refresh"),
    ]);

    const statuses = [a.status, b.status].sort();
    // Both requests raced with the SAME cookie (supertest's agent jar only
    // updates after a request resolves), so exactly one must win the row
    // lock and one must be treated as reuse — never both succeeding, which
    // would fork the token into two live sibling sessions.
    expect(statuses).toEqual([200, 401]);

    const winner = a.status === 200 ? a : b;
    const winnerCookie = winner.headers["set-cookie"][0];

    // The race itself is a compromise signal, so even the winning side's
    // brand-new child session must not survive it — the whole family is
    // invalidated and the user has to log in again, rather than leaving a
    // live session an attacker (the losing side, in a real attack) knows
    // the existence of.
    const followUp = await request(app).post("/api/auth/refresh").set("Cookie", winnerCookie);
    expect(followUp.status).toBe(401);
  });
});

describe("Logout does not cascade to other sessions", () => {
  it("only kills its own session, and its own stale refresh is a plain 401", async () => {
    const email = uniqueEmail("logout");
    const password = await registerAndVerify(email);

    const agentA = request.agent(app);
    const agentB = request.agent(app);
    await agentA.post("/api/auth/login").send({ email, password });
    await agentB.post("/api/auth/login").send({ email, password });

    const logoutRes = await agentA.post("/api/auth/logout");
    expect(logoutRes.status).toBe(200);

    const staleRefresh = await agentA.post("/api/auth/refresh");
    expect(staleRefresh.status).toBe(401);
    expect(staleRefresh.body.message).not.toMatch(/invalidated/i);

    const otherDevice = await agentB.post("/api/auth/refresh");
    expect(otherDevice.status).toBe(200);
  });
});

describe("Session management", () => {
  it("lists sessions and revoking one doesn't affect others", async () => {
    const email = uniqueEmail("sessions");
    const password = await registerAndVerify(email);

    const agentA = request.agent(app);
    const agentB = request.agent(app);
    // Distinguish the two sessions by User-Agent rather than creation
    // order — createdAt is a DATETIME column (whole-second precision), so
    // two logins in the same test can land in the same second and sorting
    // by timestamp is not a reliable way to tell them apart.
    const loginA = await agentA
      .post("/api/auth/login")
      .set("User-Agent", "agent-A")
      .send({ email, password });
    await agentB.post("/api/auth/login").set("User-Agent", "agent-B").send({ email, password });
    const accessToken = loginA.body.accessToken;

    const list = await request(app).get("/api/auth/sessions").set("Authorization", `Bearer ${accessToken}`);
    expect(list.status).toBe(200);
    expect(list.body.sessions.length).toBe(2);

    const sessionA = list.body.sessions.find((s: any) => s.userAgent === "agent-A");
    expect(sessionA).toBeDefined();
    const sessionAId = sessionA.id;

    const revoke = await request(app)
      .delete(`/api/auth/sessions/${sessionAId}`)
      .set("Authorization", `Bearer ${accessToken}`);
    expect(revoke.status).toBe(200);

    const staleRefresh = await agentA.post("/api/auth/refresh");
    expect(staleRefresh.status).toBe(401);
    expect(staleRefresh.body.message).not.toMatch(/invalidated/i);

    const otherDevice = await agentB.post("/api/auth/refresh");
    expect(otherDevice.status).toBe(200);
  });

  it("returns 404 revoking a session that doesn't belong to you", async () => {
    const email = uniqueEmail("otherowner");
    const password = await registerAndVerify(email);
    const login = await request(app).post("/api/auth/login").send({ email, password });

    const res = await request(app)
      .delete("/api/auth/sessions/00000000-0000-0000-0000-000000000000")
      .set("Authorization", `Bearer ${login.body.accessToken}`);
    expect(res.status).toBe(404);
  });

  it("rejects /me without a token", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });
});

describe("Forgot / reset password", () => {
  it("responds identically whether or not the email exists (no enumeration)", async () => {
    const email = uniqueEmail("forgot");
    await registerAndVerify(email);

    const real = await request(app).post("/api/auth/forgot-password").send({ email });
    const fake = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "definitely-not-registered@example.com" });

    expect(real.status).toBe(200);
    expect(fake.status).toBe(200);
    expect(real.body.message).toBe(fake.body.message);
  });

  it("resets the password and revokes every existing session", async () => {
    const email = uniqueEmail("reset");
    const oldPassword = await registerAndVerify(email);
    const agent = request.agent(app);
    await agent.post("/api/auth/login").send({ email, password: oldPassword });

    await request(app).post("/api/auth/forgot-password").send({ email });
    const token = extractTokenFromLastEmail();

    const reset = await request(app)
      .post(`/api/auth/reset-password/${token}`)
      .send({ password: "BrandNewPassword456" });
    expect(reset.status).toBe(200);

    const oldLogin = await request(app).post("/api/auth/login").send({ email, password: oldPassword });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post("/api/auth/login")
      .send({ email, password: "BrandNewPassword456" });
    expect(newLogin.status).toBe(200);

    // The session that existed before the reset must be dead now.
    const preResetSessionRefresh = await agent.post("/api/auth/refresh");
    expect(preResetSessionRefresh.status).toBe(401);
  });

  it("rejects an invalid or expired reset token with 400", async () => {
    const res = await request(app)
      .post("/api/auth/reset-password/not-a-real-token")
      .send({ password: "SomeNewPassword123" });
    expect(res.status).toBe(400);
  });
});
