import sequelize from "../config/sequelize";

// Email delivery mechanics (Ethereal test-account creation, actual SMTP
// send) were already verified manually against the running dev server —
// mocked here so tests exercise auth logic without a real network call.
jest.mock("../config/mailer", () => ({
  sendMail: jest.fn().mockResolvedValue(undefined),
}));

afterAll(async () => {
  await sequelize.close();
});
