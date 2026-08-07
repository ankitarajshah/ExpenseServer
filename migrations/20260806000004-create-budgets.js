module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("Budgets", {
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
      name: {
        type: Sequelize.DataTypes.STRING,
        allowNull: false,
      },
      amount: {
        type: Sequelize.DataTypes.FLOAT,
        allowNull: false,
      },
      period: {
        type: Sequelize.DataTypes.ENUM("weekly", "monthly", "yearly"),
        allowNull: false,
      },
      categoryId: {
        type: Sequelize.DataTypes.UUID,
        // Nullable = an "overall" budget (all spending, any category). No
        // onDelete override — defaults to RESTRICT, same as
        // Transactions.categoryId already does, since a category
        // referenced by a budget must not be deletable out from under it
        // (enforced again at the app layer in categoryService.deleteCategory).
        allowNull: true,
        references: {
          model: "Categories",
          key: "id",
        },
      },
      isActive: {
        type: Sequelize.DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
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
    await queryInterface.addIndex("Budgets", ["userId"]);
    await queryInterface.addIndex("Budgets", ["userId", "categoryId", "period"]);
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable("Budgets");
  },
};
