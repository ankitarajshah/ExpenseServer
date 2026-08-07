module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("Goals", {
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
      targetAmount: {
        type: Sequelize.DataTypes.FLOAT,
        allowNull: false,
      },
      targetDate: {
        type: Sequelize.DataTypes.DATE,
        allowNull: true,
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
    await queryInterface.addIndex("Goals", ["userId"]);

    await queryInterface.createTable("GoalContributions", {
      id: {
        type: Sequelize.DataTypes.UUID,
        defaultValue: Sequelize.DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      goalId: {
        type: Sequelize.DataTypes.UUID,
        allowNull: false,
        references: {
          model: "Goals",
          key: "id",
        },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      // Denormalized alongside goalId so every query can scope directly by
      // userId (matches the pattern on every other resource table) without
      // an extra join through Goals just to check ownership.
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
      amount: {
        type: Sequelize.DataTypes.FLOAT,
        allowNull: false,
      },
      date: {
        type: Sequelize.DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
      note: {
        type: Sequelize.DataTypes.STRING,
        allowNull: true,
      },
      // No updatedAt — contributions are immutable records (create + delete
      // only, no update endpoint), same append-only spirit as AuditLog.
      createdAt: {
        type: Sequelize.DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
    });
    await queryInterface.addIndex("GoalContributions", ["goalId"]);
    await queryInterface.addIndex("GoalContributions", ["userId"]);
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable("GoalContributions");
    await queryInterface.dropTable("Goals");
  },
};
