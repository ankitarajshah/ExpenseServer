"use strict";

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
        allowNull: false,
        references: {
          model: "Transactions",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE", // Typically, you might want to delete the tags if the transaction is deleted
      },
      tagId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "Tags",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE", // Same as above for tag deletion
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("TransactionTags");
  },
};
