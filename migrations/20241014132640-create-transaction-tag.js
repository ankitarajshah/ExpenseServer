"use strict";
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("TransactionTags", {
      id: {
        allowNull: false,
        primaryKey: true,
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
      },
      transactionId: {
        type: Sequelize.UUID,
        allowNull: false, // Ensure that the transactionId cannot be null
        references: {
          model: "Transactions", // Reference to Transactions table
          key: "id",
        },
        onDelete: "CASCADE", // Optional: Delete TransactionTags when a Transaction is deleted
        onUpdate: "CASCADE", // Optional: Update transactionId when Transactions are updated
      },
      tagId: {
        type: Sequelize.UUID,
        allowNull: false, // Ensure that the tagId cannot be null
        references: {
          model: "Tags", // Reference to Tags table
          key: "id",
        },
        onDelete: "CASCADE", // Optional: Delete TransactionTags when a Tag is deleted
        onUpdate: "CASCADE", // Optional: Update tagId when Tags are updated
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
      },
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("TransactionTags");
  },
};
