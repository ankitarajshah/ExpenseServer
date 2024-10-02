require("dotenv").config();
module.exports = {
  development: {
    username: "root",
    password: "admin@123",
    database: "mern_expense_manager",
    host: "127.0.0.1",
    dialect: "mysql",
  },
  test: {
    username: "root",
    password: "admin@123",
    database: "mern_expense_manager",
    host: "127.0.0.1",
    dialect: "mysql",
  },
  production: {
    username: "root",
    password: "admin@123",
    database: "mern_expense_manager",
    host: "127.0.0.1",
    dialect: "mysql",
  },
};