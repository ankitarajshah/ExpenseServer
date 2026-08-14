module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable("PlaidItems", {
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
        type: Sequelize.DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      // AES-256-GCM ciphertext (utils/encryption.ts) — never stored or
      // returned in plaintext, this is a bank-credential-equivalent secret.
      accessTokenEncrypted: {
        type: Sequelize.DataTypes.TEXT,
        allowNull: false,
      },
      institutionId: {
        type: Sequelize.DataTypes.STRING,
        allowNull: true,
      },
      institutionName: {
        type: Sequelize.DataTypes.STRING,
        allowNull: true,
      },
      status: {
        type: Sequelize.DataTypes.ENUM("active", "error"),
        allowNull: false,
        defaultValue: "active",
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
    await queryInterface.addIndex("PlaidItems", ["userId"]);
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable("PlaidItems");
  },
};
