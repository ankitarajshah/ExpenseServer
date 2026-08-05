module.exports = {
  up: async (queryInterface) => {
    // Account numbers move from globally unique to unique-per-user, the
    // same reasoning as Tags.title in the earlier userId-retrofit migration
    // — two different tenants should each be able to use the same account
    // number without colliding (they're not sharing a real bank, just a
    // label in this app), and this was missed when that migration handled
    // Tags but not Accounts.
    await queryInterface.removeIndex("Accounts", "accNumber");
    await queryInterface.addIndex("Accounts", ["userId", "accNumber"], {
      unique: true,
      name: "accounts_user_id_acc_number_unique",
    });
  },

  down: async (queryInterface) => {
    await queryInterface.removeIndex("Accounts", "accounts_user_id_acc_number_unique");
    await queryInterface.addIndex("Accounts", ["accNumber"], {
      unique: true,
      name: "accNumber",
    });
  },
};
