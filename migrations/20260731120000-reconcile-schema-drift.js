module.exports = {
  up: async (queryInterface, Sequelize) => {
    // These three columns had drifted from their original migrations without
    // ever being recorded — the live schema and the Sequelize models already
    // reflect the values below, but a fresh `db:migrate` on an empty database
    // would reproduce the old, incorrect constraints. This migration brings
    // the migration history back in sync with reality.
    await queryInterface.changeColumn("Transactions", "amount", {
      type: Sequelize.DataTypes.FLOAT,
      allowNull: true,
    });
    await queryInterface.changeColumn("Transactions", "accountId", {
      type: Sequelize.DataTypes.UUID,
      allowNull: true,
    });
    await queryInterface.changeColumn("Accounts", "name", {
      type: Sequelize.DataTypes.STRING,
      allowNull: false,
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.changeColumn("Transactions", "amount", {
      type: Sequelize.DataTypes.FLOAT,
      allowNull: false,
    });
    await queryInterface.changeColumn("Transactions", "accountId", {
      type: Sequelize.DataTypes.UUID,
      allowNull: false,
    });
    await queryInterface.changeColumn("Accounts", "name", {
      type: Sequelize.DataTypes.STRING,
      allowNull: true,
    });
  },
};
