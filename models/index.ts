import { Sequelize } from "sequelize-typescript";

import { Category, initCategoryModel } from "./category";
import { Account, initAccountModel } from "./account";
import { Person, initPersonModel } from "./person";
import { Tag, initTagModel } from "./tag";
import { Transaction, initTransactionModel } from "./transaction";
import { TransactionTag, initTransactionTagModel } from "./transactiontag";
import { User, initUserModel } from "./user";
import { RefreshToken, initRefreshTokenModel } from "./refreshtoken";
import { AuditLog, initAuditLogModel } from "./auditLog";
import { SystemSetting, initSystemSettingModel } from "./systemSetting";
import { Budget, initBudgetModel } from "./budget";
import { Goal, initGoalModel } from "./goal";
import { GoalContribution, initGoalContributionModel } from "./goalContribution";
import { PlaidItem, initPlaidItemModel } from "./plaidItem";
import { PlaidTransaction, initPlaidTransactionModel } from "./plaidTransaction";
import sequelize from "../config/sequelize";

const initModels = (sequelize: Sequelize) => {
  initCategoryModel(sequelize);
  initAccountModel(sequelize);
  initPersonModel(sequelize);
  initTagModel(sequelize);
  initTransactionModel(sequelize);
  initTransactionTagModel(sequelize);
  initUserModel(sequelize);
  initRefreshTokenModel(sequelize);
  initAuditLogModel(sequelize);
  initSystemSettingModel(sequelize);
  initBudgetModel(sequelize);
  initGoalModel(sequelize);
  initGoalContributionModel(sequelize);
  initPlaidItemModel(sequelize);
  initPlaidTransactionModel(sequelize);

  Category.associate({ Category, Transaction, User });
  Transaction.associate({ Category, Account, Person, Tag, User });
  Tag.associate({ Transaction, User });
  // Account.associate/Person.associate previously existed but were never
  // called here — their hasMany(Transaction) associations were dead code
  // since the original build. Wiring them up now alongside the new userId
  // associations, since we're touching every one of these calls anyway.
  Account.associate({ Transaction, User });
  Person.associate({ Transaction, User });
  User.associate({ RefreshToken });
  RefreshToken.associate({ User });
  AuditLog.associate({ User });
  SystemSetting.associate({ User });
  Budget.associate({ User, Category });
  Goal.associate({ User });
  GoalContribution.associate({ Goal, User });
  PlaidItem.associate({ User, PlaidTransaction });
  PlaidTransaction.associate({ User, PlaidItem });

  User.hasMany(Account, { foreignKey: "userId", as: "accounts" });
  User.hasMany(Category, { foreignKey: "userId", as: "categories" });
  User.hasMany(Person, { foreignKey: "userId", as: "persons" });
  User.hasMany(Tag, { foreignKey: "userId", as: "tags" });
  User.hasMany(Transaction, { foreignKey: "userId", as: "transactions" });
  User.hasMany(AuditLog, { foreignKey: "actorUserId", as: "auditLogs" });
  User.hasMany(Budget, { foreignKey: "userId", as: "budgets" });
  User.hasMany(Goal, { foreignKey: "userId", as: "goals" });
  Goal.hasMany(GoalContribution, { foreignKey: "goalId", as: "contributions" });
  User.hasMany(PlaidItem, { foreignKey: "userId", as: "plaidItems" });

  TransactionTag.belongsTo(Transaction, {
    foreignKey: "transactionId",
    as: "transaction",
  });
  TransactionTag.belongsTo(Tag, {
    foreignKey: "tagId",
    as: "tag",
  });
};

export {
  initModels,
  Category,
  Account,
  Person,
  Tag,
  Transaction,
  TransactionTag,
  User,
  RefreshToken,
  AuditLog,
  SystemSetting,
  Budget,
  Goal,
  GoalContribution,
  PlaidItem,
  PlaidTransaction,
};
