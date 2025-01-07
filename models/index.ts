import { Sequelize } from "sequelize-typescript";

import { Category, initCategoryModel } from "./category";
import { Account, initAccountModel } from "./account";
import { Person, initPersonModel } from "./person";
import { Tag, initTagModel } from "./tag";
import { Transaction, initTransactionModel } from "./transaction";
import { TransactionTag, initTransactionTagModel } from "./transactiontag";
import sequelize from "../config/sequelize";

const initModels = (sequelize: Sequelize) => {
  initCategoryModel(sequelize);
  initAccountModel(sequelize);
  initPersonModel(sequelize);
  initTagModel(sequelize);
  initTransactionModel(sequelize);
  initTransactionTagModel(sequelize);

  Category.associate({ Category, Transaction });
  Transaction.associate({ Category, Account, Person, Tag });
  Tag.associate({ Transaction });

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
};
