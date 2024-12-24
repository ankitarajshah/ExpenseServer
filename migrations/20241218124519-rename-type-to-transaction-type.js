'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // First, add a new column 'transactionType'
    await queryInterface.addColumn('Transactions', 'transactionType', {
      type: Sequelize.STRING,
      allowNull: true,
      defaultValue: null,
    });

    // Then, copy the data from 'type' to 'transactionType'
    await queryInterface.sequelize.query(`
      UPDATE Transactions 
      SET transactionType = type
    `);

    // Finally, drop the old column 'type'
    await queryInterface.removeColumn('Transactions', 'type');
  },

  down: async (queryInterface, Sequelize) => {
    // Add back the old column 'type'
    await queryInterface.addColumn('Transactions', 'type', {
      type: Sequelize.ENUM('credit', 'debit'),
      allowNull: true,
      defaultValue: null,
    });

    // Copy data back from 'transactionType' to 'type'
    await queryInterface.sequelize.query(`
      UPDATE Transactions 
      SET type = transactionType
    `);

    // Remove the new column 'transactionType'
    await queryInterface.removeColumn('Transactions', 'transactionType');
  }
};
