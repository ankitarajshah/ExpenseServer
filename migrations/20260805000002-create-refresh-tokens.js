module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("RefreshTokens", {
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
      tokenHash: {
        type: Sequelize.DataTypes.STRING,
        allowNull: false,
      },
      expiresAt: {
        type: Sequelize.DataTypes.DATE,
        allowNull: false,
      },
      revokedAt: {
        type: Sequelize.DataTypes.DATE,
        allowNull: true,
      },
      userAgent: {
        type: Sequelize.DataTypes.STRING,
        allowNull: true,
      },
      ipAddress: {
        type: Sequelize.DataTypes.STRING,
        allowNull: true,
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
    await queryInterface.addIndex("RefreshTokens", ["userId"]);
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable("RefreshTokens");
  },
};
