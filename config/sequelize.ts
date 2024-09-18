import { Sequelize } from "sequelize-typescript";
import { Dialect } from "sequelize";
import { currentConfig } from "./dbConfig"; // Make sure this file exports the correct configuration
const sequelize = new Sequelize(
  currentConfig.database as string,
  currentConfig.username as string,
  currentConfig.password as string,
  {
    host: currentConfig.host,
    dialect: currentConfig.dialect as Dialect,
    port: currentConfig.port,
  }
);

export default sequelize;
