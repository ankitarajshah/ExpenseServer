/** @type {import('jest').Config} */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  setupFiles: ["<rootDir>/tests/env.ts"],
  setupFilesAfterEnv: ["<rootDir>/tests/setup.ts"],
  testMatch: ["<rootDir>/tests/**/*.test.ts"],
  testTimeout: 15000,
  // Auth tests share one MySQL test database and mutate the same tables
  // (Users/RefreshTokens) — running files in parallel would race and cause
  // flaky cross-test data collisions.
  maxWorkers: 1,
};
