module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("PlaidTransactions", {
      id: {
        type: Sequelize.DataTypes.UUID,
        defaultValue: Sequelize.DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      userId: {
        type: Sequelize.DataTypes.UUID,
        allowNull: false,
        references: {
          model: "Users",
          key: "id",
        },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      plaidItemId: {
        type: Sequelize.DataTypes.UUID,
        allowNull: false,
        references: {
          model: "PlaidItems",
          key: "id",
        },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      plaidTransactionId: {
        type: Sequelize.DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      accountName: {
        type: Sequelize.DataTypes.STRING,
        allowNull: true,
      },
      name: {
        type: Sequelize.DataTypes.STRING,
        allowNull: false,
      },
      amount: {
        type: Sequelize.DataTypes.FLOAT,
        allowNull: false,
      },
      isoCurrencyCode: {
        type: Sequelize.DataTypes.STRING,
        allowNull: true,
      },
      date: {
        type: Sequelize.DataTypes.DATEONLY,
        allowNull: false,
      },
      pending: {
        type: Sequelize.DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      createdAt: {
        type: Sequelize.DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
      updatedAt: {
        type: Sequelize.DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
    });
    await queryInterface.addIndex("PlaidTransactions", ["userId"]);
    await queryInterface.addIndex("PlaidTransactions", ["plaidItemId"]);
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable("PlaidTransactions");
  },
};
