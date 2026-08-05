// One-off backfill for the userId multi-tenancy retrofit — run manually via
// `npx ts-node scripts/backfillUserId.ts` after the nullable-userId migration
// (migrations/20260805000003-add-user-id-to-existing-tables.js) and BEFORE
// the follow-up NOT-NULL migration. Deliberately a plain script, not a
// migration itself: assigning ownership of pre-existing data is a real
// decision (who owns it), not a schema change, and using raw SQL here
// (rather than the Sequelize models) means Category's level-computation
// hooks don't fire during the backfill.
import sequelize from "../config/sequelize";

const TARGET_USER_ID = process.env.BACKFILL_USER_ID || "06c4255f-1893-47ca-937e-b6470ecad118";
const TABLES = ["Accounts", "Categories", "Person", "Tags", "Transactions"];

const main = async () => {
  console.log(`Backfilling userId=${TARGET_USER_ID} into: ${TABLES.join(", ")}`);

  for (const table of TABLES) {
    const [beforeRows] = await sequelize.query(
      `SELECT COUNT(*) as count FROM \`${table}\` WHERE userId IS NULL`
    );
    const beforeCount = (beforeRows as any[])[0].count;

    await sequelize.query(`UPDATE \`${table}\` SET userId = ? WHERE userId IS NULL`, {
      replacements: [TARGET_USER_ID],
    });

    console.log(`  ${table}: backfilled ${beforeCount} row(s)`);
  }

  console.log("Verifying no NULL userId rows remain...");
  let allClear = true;
  for (const table of TABLES) {
    const [remaining] = await sequelize.query(
      `SELECT COUNT(*) as count FROM \`${table}\` WHERE userId IS NULL`
    );
    const count = (remaining as any[])[0].count;
    if (count > 0) {
      allClear = false;
      console.error(`  ${table}: ${count} row(s) STILL have a NULL userId`);
    }
  }

  if (!allClear) {
    throw new Error("Backfill incomplete — do not run the NOT NULL migration yet.");
  }

  console.log("Backfill complete and verified. Safe to run the NOT NULL migration next.");
};

main()
  .then(() => sequelize.close())
  .catch(async (error) => {
    console.error("Backfill failed:", error);
    await sequelize.close();
    process.exit(1);
  });
