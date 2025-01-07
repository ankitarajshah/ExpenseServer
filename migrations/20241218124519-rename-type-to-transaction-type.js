"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn("Transactions", "transactionType", {
      type: Sequelize.STRING,
      allowNull: true,
      defaultValue: null,
    });

    await queryInterface.sequelize.query(`
      UPDATE Transactions 
      SET transactionType = type
    `);

    await queryInterface.removeColumn("Transactions", "type");
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn("Transactions", "type", {
      type: Sequelize.ENUM("credit", "debit"),
      allowNull: true,
      defaultValue: null,
    });

    await queryInterface.sequelize.query(`
      UPDATE Transactions 
      SET type = transactionType
    `);

    await queryInterface.removeColumn("Transactions", "transactionType");
  },
};
