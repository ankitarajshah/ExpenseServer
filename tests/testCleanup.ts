import { User } from "../models/user";
import { RefreshToken } from "../models/refreshtoken";
import { AuditLog } from "../models/auditLog";
import { Budget } from "../models/budget";
import { Transaction } from "../models/transaction";
import { Category } from "../models/category";
import { Account } from "../models/account";
import { Person } from "../models/person";
import { Tag } from "../models/tag";

// Deletes every "@example.com" fixture user left over from a previous test
// run, along with everything it owns — in FK-dependency order. Budget and
// Transaction both have a RESTRICT categoryId FK, so they must be gone
// before Category is deleted; Category/Account/Person/Tag must be gone
// before User's own CASCADE delete fires, otherwise a straggler row from an
// earlier crashed run blocks the whole beforeAll with a raw FK error.
export const cleanupTestUsers = async () => {
  const users = await User.findAll({ where: {} });
  const testUsers = users.filter((u) => u.email.endsWith("@example.com"));
  for (const user of testUsers) {
    await RefreshToken.destroy({ where: { userId: user.id } });
    await AuditLog.destroy({ where: { actorUserId: user.id } });
    await Budget.destroy({ where: { userId: user.id } });
    await Transaction.destroy({ where: { userId: user.id } });
    await Category.destroy({ where: { userId: user.id } });
    await Account.destroy({ where: { userId: user.id } });
    await Person.destroy({ where: { userId: user.id } });
    await Tag.destroy({ where: { userId: user.id } });
    await user.destroy();
  }
};
