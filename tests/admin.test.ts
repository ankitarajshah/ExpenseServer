import request from "supertest";
import app from "../app";
import { User } from "../models/user";
import { RefreshToken } from "../models/refreshtoken";
import { AuditLog } from "../models/auditLog";
import { SystemSetting } from "../models/systemSetting";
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

const PASSWORD = "SuperSecret123";

const registerAndVerify = async (label: string): Promise<{ id: string; email: string }> => {
  const email = uniqueEmail(label);
  await request(app)
    .post("/api/auth/register")
    .send({ name: label, email, password: PASSWORD });
  const token = extractTokenFromLastEmail();
  await request(app).get(`/api/auth/verify-email/${token}`);
  const user = await User.findOne({ where: { email } });
  return { id: user!.id, email };
};

const login = async (email: string): Promise<string> => {
  const res = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
  return res.body.accessToken;
};

const registerAndLogin = async (label: string): Promise<{ id: string; token: string }> => {
  const { id, email } = await registerAndVerify(label);
  return { id, token: await login(email) };
};

// The JWT access token bakes `role` in at sign time and is never re-checked
// against the DB per-request — promoting a user AFTER they've already
// logged in leaves their existing token carrying the old role. Every admin
// test needs the DB role flipped BEFORE the login that mints the token.
const createAdmin = async (label: string): Promise<{ id: string; token: string }> => {
  const { id, email } = await registerAndVerify(label);
  await User.update({ role: "admin" }, { where: { id } });
  return { id, token: await login(email) };
};

beforeAll(async () => {
  const users = await User.findAll({ where: {} });
  const testUsers = users.filter((u) => u.email.endsWith("@example.com"));
  for (const user of testUsers) {
    await RefreshToken.destroy({ where: { userId: user.id } });
    await AuditLog.destroy({ where: { actorUserId: user.id } });
    await user.destroy();
  }
  // Belt-and-suspenders reset in case a previous run crashed mid-test and
  // left maintenanceMode/registrationEnabled flipped.
  await SystemSetting.update({ value: false }, { where: { key: "maintenanceMode" } });
  await SystemSetting.update({ value: true }, { where: { key: "registrationEnabled" } });
  await SystemSetting.update({ value: 100 }, { where: { key: "maxBulkInsertSize" } });
});

describe("Admin route gating", () => {
  it.each([
    ["get", "/api/admin/users"],
    ["get", "/api/admin/settings"],
    ["get", "/api/admin/audit-logs"],
  ])("%s %s returns 403 for a non-admin", async (method, url) => {
    const { token } = await registerAndLogin("nonadmin");
    const res = await (request(app) as any)[method](url).set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it("returns 401 with no token", async () => {
    const res = await request(app).get("/api/admin/users");
    expect(res.status).toBe(401);
  });
});

describe("User management", () => {
  it("admin can list and view users", async () => {
    const admin = await createAdmin("admin-list");
    const target = await registerAndLogin("target-list");

    const list = await request(app)
      .get("/api/admin/users")
      .set("Authorization", `Bearer ${admin.token}`);
    expect(list.status).toBe(200);
    expect(list.body.users.some((u: any) => u.id === target.id)).toBe(true);

    const detail = await request(app)
      .get(`/api/admin/users/${target.id}`)
      .set("Authorization", `Bearer ${admin.token}`);
    expect(detail.status).toBe(200);
    expect(detail.body.user.id).toBe(target.id);
    expect(detail.body.counts).toEqual({
      accounts: 0,
      categories: 0,
      persons: 0,
      tags: 0,
      transactions: 0,
    });
  });

  it("rejects an admin changing their own role or status", async () => {
    const admin = await createAdmin("admin-self");

    const roleRes = await request(app)
      .patch(`/api/admin/users/${admin.id}/role`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ role: "user" });
    expect(roleRes.status).toBe(400);

    const statusRes = await request(app)
      .patch(`/api/admin/users/${admin.id}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ isActive: false });
    expect(statusRes.status).toBe(400);
  });

  it("promotes and demotes a user, recording an audit log entry each time", async () => {
    const admin = await createAdmin("admin-promote");
    const target = await registerAndLogin("target-promote");

    const promoteRes = await request(app)
      .patch(`/api/admin/users/${target.id}/role`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ role: "admin" });
    expect(promoteRes.status).toBe(200);
    expect(promoteRes.body.user.role).toBe("admin");

    const demoteRes = await request(app)
      .patch(`/api/admin/users/${target.id}/role`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ role: "user" });
    expect(demoteRes.status).toBe(200);
    expect(demoteRes.body.user.role).toBe("user");

    const logs = await request(app)
      .get(`/api/admin/audit-logs?targetType=User`)
      .set("Authorization", `Bearer ${admin.token}`);
    expect(logs.status).toBe(200);
    const roleChanges = logs.body.logs.filter(
      (l: any) => l.targetId === target.id && l.action === "user.role_changed"
    );
    expect(roleChanges.length).toBe(2);
  });

  it("deactivating a user blocks their next login and kills their existing session", async () => {
    const admin = await createAdmin("admin-deactivate");
    const target = await registerAndLogin("target-deactivate");

    const deactivateRes = await request(app)
      .patch(`/api/admin/users/${target.id}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ isActive: false });
    expect(deactivateRes.status).toBe(200);
    expect(deactivateRes.body.user.isActive).toBe(false);

    // Their session (already-issued refresh token) is dead...
    const remaining = await RefreshToken.count({
      where: { userId: target.id, revokedAt: null },
    });
    expect(remaining).toBe(0);

    // ...and a fresh login attempt is rejected outright.
    const targetEmail = (await User.findByPk(target.id))!.email;
    const loginRes = await request(app)
      .post("/api/auth/login")
      .send({ email: targetEmail, password: PASSWORD });
    expect(loginRes.status).toBe(403);

    // Reactivating restores login.
    const reactivateRes = await request(app)
      .patch(`/api/admin/users/${target.id}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ isActive: true });
    expect(reactivateRes.status).toBe(200);

    const loginAgain = await request(app)
      .post("/api/auth/login")
      .send({ email: targetEmail, password: PASSWORD });
    expect(loginAgain.status).toBe(200);
  });

  it("revoking sessions without deactivating still allows a fresh login", async () => {
    const admin = await createAdmin("admin-revoke");
    const target = await registerAndLogin("target-revoke");

    const revokeRes = await request(app)
      .post(`/api/admin/users/${target.id}/revoke-sessions`)
      .set("Authorization", `Bearer ${admin.token}`);
    expect(revokeRes.status).toBe(200);

    const remaining = await RefreshToken.count({
      where: { userId: target.id, revokedAt: null },
    });
    expect(remaining).toBe(0);

    const targetEmail = (await User.findByPk(target.id))!.email;
    const loginRes = await request(app)
      .post("/api/auth/login")
      .send({ email: targetEmail, password: PASSWORD });
    expect(loginRes.status).toBe(200);
  });
});

describe("System settings", () => {
  it("admin can list and update settings, recording an audit log entry", async () => {
    const admin = await createAdmin("admin-settings");

    const list = await request(app)
      .get("/api/admin/settings")
      .set("Authorization", `Bearer ${admin.token}`);
    expect(list.status).toBe(200);
    expect(list.body.settings.some((s: any) => s.key === "maxBulkInsertSize")).toBe(true);

    const update = await request(app)
      .patch("/api/admin/settings/maxBulkInsertSize")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ value: 5 });
    expect(update.status).toBe(200);
    expect(update.body.setting.value).toBe(5);

    const logs = await request(app)
      .get("/api/admin/audit-logs?targetType=SystemSetting")
      .set("Authorization", `Bearer ${admin.token}`);
    expect(
      logs.body.logs.some(
        (l: any) => l.targetId === "maxBulkInsertSize" && l.action === "setting.updated"
      )
    ).toBe(true);

    // Reset for other tests.
    await SystemSetting.update({ value: 100 }, { where: { key: "maxBulkInsertSize" } });
  });

  it("maintenanceMode blocks legacy resource routes but not auth or admin routes", async () => {
    const admin = await createAdmin("admin-maintenance");

    await SystemSetting.update({ value: true }, { where: { key: "maintenanceMode" } });
    try {
      const transactions = await request(app)
        .get("/api/transactions?status=all&page=1&limit=5")
        .set("Authorization", `Bearer ${admin.token}`);
      expect(transactions.status).toBe(503);

      const adminUsers = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${admin.token}`);
      expect(adminUsers.status).toBe(200);

      const loginRes = await request(app)
        .post("/api/auth/login")
        .send({ email: "definitely-not-registered@example.com", password: "whatever123" });
      expect(loginRes.status).not.toBe(503);
    } finally {
      await SystemSetting.update({ value: false }, { where: { key: "maintenanceMode" } });
    }
  });

  it("registrationEnabled=false blocks new registration", async () => {
    await SystemSetting.update({ value: false }, { where: { key: "registrationEnabled" } });
    try {
      const res = await request(app)
        .post("/api/auth/register")
        .send({ name: "Blocked", email: uniqueEmail("blocked"), password: PASSWORD });
      expect(res.status).toBe(403);
    } finally {
      await SystemSetting.update({ value: true }, { where: { key: "registrationEnabled" } });
    }
  });
});

describe("Bulk insert size cap", () => {
  it("rejects a batch larger than maxBulkInsertSize", async () => {
    const { token } = await registerAndLogin("bulk-cap");
    await SystemSetting.update({ value: 3 }, { where: { key: "maxBulkInsertSize" } });
    try {
      const transactions = Array.from({ length: 5 }, (_, i) => ({
        title: `Bulk tx ${i}`,
        date: "2026-01-01",
        status: "pending",
      }));
      const res = await request(app)
        .post("/api/transactions/bulk")
        .set("Authorization", `Bearer ${token}`)
        .send({ transactions });
      expect(res.status).toBe(400);
    } finally {
      await SystemSetting.update({ value: 100 }, { where: { key: "maxBulkInsertSize" } });
    }
  });
});
