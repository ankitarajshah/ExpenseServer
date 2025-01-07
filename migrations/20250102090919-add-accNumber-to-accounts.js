module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn("Accounts", "accNumber", {
      type: Sequelize.DataTypes.STRING,
      allowNull: false,
      unique: true, 
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn("Accounts", "accNumber");
  },
};
