"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.removeColumn("Transactions", "description");
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.addColumn("Transactions", "description", {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },
};
