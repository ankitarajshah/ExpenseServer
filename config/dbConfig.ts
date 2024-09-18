import dotenv from "dotenv";
import { Dialect } from "sequelize";

dotenv.config(); // Load environment variables

type Environment = "development" | "test" | "production";
const environment: Environment =
  (process.env.NODE_ENV as Environment) || "development";

export const dbConfig = {
  development: {
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST || "127.0.0.1",
    dialect: (process.env.DB_DIALECT as Dialect) || "mysql",
    port: parseInt(process.env.DB_PORT || "3306", 10),
  },
  test: {
    username: process.env.DB_USERNAME || "root",
    password: process.env.DB_PASSWORD || null,
    database: process.env.DB_NAME_TEST || "database_test",
    host: process.env.DB_HOST || "127.0.0.1",
    dialect: (process.env.DB_DIALECT as Dialect) || "mysql",
    port: parseInt(process.env.DB_PORT || "3306", 10),
  },
  production: {
    username: process.env.DB_USERNAME || "root",
    password: process.env.DB_PASSWORD || null,
    database: process.env.DB_NAME_PRODUCTION || "database_production",
    host: process.env.DB_HOST || "127.0.0.1",
    dialect: (process.env.DB_DIALECT as Dialect) || "mysql",
    port: parseInt(process.env.DB_PORT || "3306", 10),
  },
};

export const currentConfig = dbConfig[environment];
