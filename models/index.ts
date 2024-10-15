import { Sequelize } from 'sequelize';
import { Category, initCategoryModel } from "./category";
import { Account, initAccountModel } from "./account";
import { Person, initPersonModel } from "./person"; // Ensure correct import
import { Tag, initTagModel } from "./tag";
import { Transaction, initTransactionModel } from "./transaction";
import TransactionTag from "./transactiontag"; // Assuming this is a simple join table model
import sequelize from "../config/sequelize"; // Make sure this path is correct

// Initialize models
const initModels = (sequelize: Sequelize) => {
  initCategoryModel(sequelize);
  initAccountModel(sequelize);
  initPersonModel(sequelize); // Ensure this line matches your export
  initTagModel(sequelize);
  initTransactionModel(sequelize);

  // Set up associations
  // Make sure to pass only the necessary models for association
  Transaction.associate({ 
    Category, 
    Account, 
    Person, 
    Tag 
  });
  Tag.associate({ 
    Transaction 
  }); // Associate Tag with Transaction through TransactionTag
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
