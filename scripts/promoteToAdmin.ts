// One-off bootstrap for the Milestone 4 admin foundation — run manually via
// `npx ts-node scripts/promoteToAdmin.ts`. There's no in-app way to create
// the first admin (every admin endpoint requires an admin to call it), so
// this is a deliberate, manually-run escape hatch, same pattern as
// scripts/backfillUserId.ts.
import sequelize from "../config/sequelize";
import { initModels, User } from "../models";

const ADMIN_EMAIL = process.env.PROMOTE_ADMIN_EMAIL || "ankitarajshah@gmail.com";

const main = async () => {
  initModels(sequelize);

  const user = await User.findOne({ where: { email: ADMIN_EMAIL } });
  if (!user) {
    throw new Error(`No user found with email ${ADMIN_EMAIL}`);
  }

  if (user.role === "admin") {
    console.log(`${ADMIN_EMAIL} is already an admin. Nothing to do.`);
    return;
  }

  user.role = "admin";
  await user.save();
  console.log(`Promoted ${ADMIN_EMAIL} (${user.id}) to admin.`);
};

main()
  .then(() => sequelize.close())
  .catch(async (error) => {
    console.error("promoteToAdmin failed:", error);
    await sequelize.close();
    process.exit(1);
  });
