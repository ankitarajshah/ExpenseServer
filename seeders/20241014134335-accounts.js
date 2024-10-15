"use strict";
const { v4: uuidv4 } = require("uuid");

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.bulkInsert("Accounts", [
      {
        id: uuidv4(), // Generate a new UUID
        name: "Account 1",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(), // Generate a new UUID
        name: "Account 2",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(), // Generate a new UUID
        name: "Account 3",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete("Accounts", null, {});
  },
};
