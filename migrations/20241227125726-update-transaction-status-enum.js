"use strict";
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.changeColumn("Transactions", "status", {
      type: Sequelize.DataTypes.ENUM("completed", "pending", "later"),
      allowNull: false,
      defaultValue: "pending",
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.changeColumn("Transactions", "status", {
      type: Sequelize.DataTypes.BOOLEAN,
      allowNull: true,
    });
  },
};
