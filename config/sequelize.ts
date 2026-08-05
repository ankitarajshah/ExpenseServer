import { Sequelize } from "sequelize-typescript";
import { Dialect } from "sequelize";
import { currentConfig } from "./dbConfig"; 
const sequelize = new Sequelize(
  currentConfig.database as string,
  currentConfig.username as string,
  currentConfig.password as string,
  {
    host: currentConfig.host,
    dialect: currentConfig.dialect as Dialect,
    port: currentConfig.port,
    // Off by default — query logs include plaintext bound parameters
    // (password reset/verification tokens, bcrypt hashes), so leaving this
    // on in dev/prod writes secrets to console/stdout. Opt in explicitly
    // when actually debugging a query.
    logging: process.env.SQL_LOGGING === "true" ? console.log : false,
  }
);

export default sequelize;
