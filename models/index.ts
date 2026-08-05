import { Sequelize } from "sequelize-typescript";

import { Category, initCategoryModel } from "./category";
import { Account, initAccountModel } from "./account";
import { Person, initPersonModel } from "./person";
import { Tag, initTagModel } from "./tag";
import { Transaction, initTransactionModel } from "./transaction";
import { TransactionTag, initTransactionTagModel } from "./transactiontag";
import { User, initUserModel } from "./user";
import { RefreshToken, initRefreshTokenModel } from "./refreshtoken";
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

  User.hasMany(Account, { foreignKey: "userId", as: "accounts" });
  User.hasMany(Category, { foreignKey: "userId", as: "categories" });
  User.hasMany(Person, { foreignKey: "userId", as: "persons" });
  User.hasMany(Tag, { foreignKey: "userId", as: "tags" });
  User.hasMany(Transaction, { foreignKey: "userId", as: "transactions" });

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
};
