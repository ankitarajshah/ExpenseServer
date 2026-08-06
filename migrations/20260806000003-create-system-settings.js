module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("SystemSettings", {
      key: {
        type: Sequelize.DataTypes.STRING,
        primaryKey: true,
        allowNull: false,
      },
      value: {
        type: Sequelize.DataTypes.JSON,
        allowNull: false,
      },
      description: {
        type: Sequelize.DataTypes.STRING,
        allowNull: true,
      },
      updatedByUserId: {
        type: Sequelize.DataTypes.UUID,
        allowNull: true,
        references: {
          model: "Users",
          key: "id",
        },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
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

    const now = new Date();
    await queryInterface.bulkInsert("SystemSettings", [
      {
        key: "maintenanceMode",
        value: JSON.stringify(false),
        description:
          "When true, the account/category/person/tag/transaction routes return 503. Auth and admin routes stay reachable.",
        createdAt: now,
        updatedAt: now,
      },
      {
        key: "registrationEnabled",
        value: JSON.stringify(true),
        description: "When false, new user registration is rejected with 403.",
        createdAt: now,
        updatedAt: now,
      },
      {
        key: "maxBulkInsertSize",
        value: JSON.stringify(100),
        description: "Maximum number of transactions allowed in a single bulk-insert request.",
        createdAt: now,
        updatedAt: now,
      },
    ]);
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable("SystemSettings");
  },
};
