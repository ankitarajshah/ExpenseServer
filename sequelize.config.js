require("dotenv").config();

const base = {
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST || "127.0.0.1",
  dialect: process.env.DB_DIALECT || "mysql",
  port: parseInt(process.env.DB_PORT || "3306", 10),
};

module.exports = {
  development: {
    ...base,
    database: process.env.DB_NAME,
  },
  test: {
    ...base,
    database: process.env.DB_NAME_TEST || "database_test",
  },
  production: {
    ...base,
    database: process.env.DB_NAME_PRODUCTION || "database_production",
  },
};
