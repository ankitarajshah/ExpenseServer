module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Every existing account predates any type distinction — 'bank' is the
    // closest fit for what they already represent (a named account with a
    // number), so it's the safe default rather than forcing a reclassification.
    await queryInterface.addColumn("Accounts", "accountType", {
      type: Sequelize.DataTypes.ENUM("cash", "bank", "credit_card"),
      allowNull: false,
      defaultValue: "bank",
    });

    // Cash accounts have no account number. MySQL treats each NULL as
    // distinct in a unique index, so relaxing this doesn't let two real
    // numbered accounts collide.
    await queryInterface.changeColumn("Accounts", "accNumber", {
      type: Sequelize.DataTypes.STRING,
      allowNull: true,
    });

    await queryInterface.addColumn("Accounts", "openingBalance", {
      type: Sequelize.DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    });

    // Only meaningful for accountType 'credit_card'; null otherwise.
    await queryInterface.addColumn("Accounts", "creditLimit", {
      type: Sequelize.DataTypes.FLOAT,
      allowNull: true,
    });

    await queryInterface.addColumn("Accounts", "paymentDueDay", {
      type: Sequelize.DataTypes.INTEGER,
      allowNull: true,
    });
  },

  down: async (queryInterface) => {
    await queryInterface.removeColumn("Accounts", "paymentDueDay");
    await queryInterface.removeColumn("Accounts", "creditLimit");
    await queryInterface.removeColumn("Accounts", "openingBalance");
    await queryInterface.changeColumn("Accounts", "accNumber", {
      type: Sequelize.DataTypes.STRING,
      allowNull: false,
    });
    await queryInterface.removeColumn("Accounts", "accountType");
  },
};
