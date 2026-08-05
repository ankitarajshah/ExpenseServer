module.exports = {
  up: async (queryInterface, Sequelize) => {
    const userIdColumn = {
      type: Sequelize.DataTypes.UUID,
      // Nullable for now — flipped to NOT NULL in a follow-up migration only
      // after the manual backfill script (scripts/backfillUserId.ts) has
      // assigned every existing row to an owner. Doing this in two steps
      // means the app never has to run, even briefly, against a schema that
      // requires a value nothing has supplied yet.
      allowNull: true,
      references: {
        model: "Users",
        key: "id",
      },
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    };

    const tables = ["Accounts", "Categories", "Person", "Tags", "Transactions"];
    for (const table of tables) {
      await queryInterface.addColumn(table, "userId", userIdColumn);
      await queryInterface.addIndex(table, ["userId"]);
    }

    // Tag titles move from globally unique to unique-per-user — two users
    // should each be able to have their own "Food" tag without colliding.
    await queryInterface.removeIndex("Tags", "title");
    await queryInterface.addIndex("Tags", ["userId", "title"], {
      unique: true,
      name: "tags_user_id_title_unique",
    });
  },

  down: async (queryInterface) => {
    await queryInterface.removeIndex("Tags", "tags_user_id_title_unique");
    await queryInterface.addIndex("Tags", ["title"], {
      unique: true,
      name: "title",
    });

    const dbName = queryInterface.sequelize.config.database;
    const tables = ["Accounts", "Categories", "Person", "Tags", "Transactions"];
    for (const table of tables) {
      // MySQL refuses to drop a column that's still part of an active
      // foreign key constraint — including the `{table}_userId_fk` that
      // migration 20260805000004's own down() re-creates when undoing it.
      // Look up and drop whatever's currently there before removing the
      // column, the same way that migration's up/down already do.
      const [constraints] = await queryInterface.sequelize.query(
        `SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE
         WHERE TABLE_SCHEMA = :dbName AND TABLE_NAME = :table
           AND COLUMN_NAME = 'userId' AND REFERENCED_TABLE_NAME = 'Users'`,
        { replacements: { dbName, table } }
      );
      for (const { CONSTRAINT_NAME } of constraints) {
        await queryInterface.sequelize.query(
          `ALTER TABLE \`${table}\` DROP FOREIGN KEY \`${CONSTRAINT_NAME}\``
        );
      }
      await queryInterface.removeColumn(table, "userId");
    }
  },
};
