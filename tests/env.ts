// Runs before any application module is imported (jest "setupFiles"), so
// config/dbConfig.ts picks "test" and connects to DB_NAME_TEST instead of
// the real development database.
process.env.NODE_ENV = "test";
