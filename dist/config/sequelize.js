"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const sequelize_typescript_1 = require("sequelize-typescript");
const dbConfig_1 = require("./dbConfig"); // Make sure this file exports the correct configuration
const sequelize = new sequelize_typescript_1.Sequelize(dbConfig_1.currentConfig.database, dbConfig_1.currentConfig.username, dbConfig_1.currentConfig.password, {
    host: dbConfig_1.currentConfig.host,
    dialect: dbConfig_1.currentConfig.dialect,
    port: dbConfig_1.currentConfig.port,
});
exports.default = sequelize;
