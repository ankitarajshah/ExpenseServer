const TABLES = ["Accounts", "Categories", "Person", "Tags", "Transactions"];

// MySQL/InnoDB refuses to MODIFY a column that's part of an active foreign
// key constraint. Rather than hardcode the auto-generated constraint
// name (which varies depending on what else already exists on the table),
// look it up dynamically and drop whatever's there before changing the
// column, then add a single, predictably-named FK back.
const dropExistingUserIdForeignKeys = async (queryInterface, table, dbName) => {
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
};

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const dbName = queryInterface.sequelize.config.database;

    for (const table of TABLES) {
      await dropExistingUserIdForeignKeys(queryInterface, table, dbName);

      await queryInterface.changeColumn(table, "userId", {
        type: Sequelize.DataTypes.UUID,
        allowNull: false,
      });

      await queryInterface.sequelize.query(
        `ALTER TABLE \`${table}\` ADD CONSTRAINT \`${table}_userId_fk\`
         FOREIGN KEY (\`userId\`) REFERENCES \`Users\`(\`id\`)
         ON DELETE CASCADE ON UPDATE CASCADE`
      );
    }
  },

  down: async (queryInterface, Sequelize) => {
    const dbName = queryInterface.sequelize.config.database;

    for (const table of TABLES) {
      await dropExistingUserIdForeignKeys(queryInterface, table, dbName);

      await queryInterface.changeColumn(table, "userId", {
        type: Sequelize.DataTypes.UUID,
        allowNull: true,
      });

      await queryInterface.sequelize.query(
        `ALTER TABLE \`${table}\` ADD CONSTRAINT \`${table}_userId_fk\`
         FOREIGN KEY (\`userId\`) REFERENCES \`Users\`(\`id\`)
         ON DELETE CASCADE ON UPDATE CASCADE`
      );
    }
  },
};
