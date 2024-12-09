// Import Sequelize
import { Sequelize } from "sequelize-typescript";

// Import Models and their initialization functions
import { Category, initCategoryModel } from "./category";
import { Account, initAccountModel } from "./account";
import { Person, initPersonModel } from "./person";
import { Tag, initTagModel } from "./tag";
import { Transaction, initTransactionModel } from "./transaction";
import { TransactionTag, initTransactionTagModel } from "./transactiontag"; // Ensure you import the init function
import sequelize from "../config/sequelize"; // Import your Sequelize instance

// Initialize models
const initModels = (sequelize: Sequelize) => {
  // Initialize each model
  initCategoryModel(sequelize);
  initAccountModel(sequelize);
  initPersonModel(sequelize);
  initTagModel(sequelize);
  initTransactionModel(sequelize);
  initTransactionTagModel(sequelize); // Initialize TransactionTag model

  // Set up associations
  Category.associate({ Category, Transaction });
  Transaction.associate({ Category, Account, Person, Tag });
  Tag.associate({ Transaction });

  // Set up associations for the TransactionTag model
  TransactionTag.belongsTo(Transaction, {
    foreignKey: "transactionId",
    as: "transaction", // Alias for accessing the Transaction
  });
  TransactionTag.belongsTo(Tag, {
    foreignKey: "tagId",
    as: "tag", // Alias for accessing the Tag
  });
};

// Export all models and initialization function
export {
  initModels,
  Category,
  Account,
  Person,
  Tag,
  Transaction,
  TransactionTag,
};
