module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("AuditLogs", {
      id: {
        type: Sequelize.DataTypes.UUID,
        defaultValue: Sequelize.DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      actorUserId: {
        type: Sequelize.DataTypes.UUID,
        allowNull: true,
        references: {
          model: "Users",
          key: "id",
        },
        // The log must outlive its actor — deleting a user should never
        // silently erase the record of what they did.
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
      },
      action: {
        type: Sequelize.DataTypes.STRING,
        allowNull: false,
      },
      targetType: {
        type: Sequelize.DataTypes.STRING,
        allowNull: true,
      },
      targetId: {
        type: Sequelize.DataTypes.STRING,
        allowNull: true,
      },
      metadata: {
        type: Sequelize.DataTypes.JSON,
        allowNull: true,
      },
      ipAddress: {
        type: Sequelize.DataTypes.STRING,
        allowNull: true,
      },
      userAgent: {
        type: Sequelize.DataTypes.STRING,
        allowNull: true,
      },
      createdAt: {
        type: Sequelize.DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
    });
    await queryInterface.addIndex("AuditLogs", ["actorUserId"]);
    await queryInterface.addIndex("AuditLogs", ["targetType", "targetId"]);
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable("AuditLogs");
  },
};
