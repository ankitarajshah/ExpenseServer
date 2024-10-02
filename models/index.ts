import sequelize from "../config/sequelize"; // Adjust the import based on your project structure
import { Person } from "./person";
import { Transaction } from "./transaction";
import { Category } from "./category";
import { Account } from "./account";
import Tag from "./tag";
import TransactionTag from "./transactiontag";

// Initialize associations
Person.associate({ Transaction });
Category.associate({ Transaction });
Account.associate({ Transaction });
Tag.associate({ Transaction });
Transaction.associate({ Person, Category, Account, Tag });
TransactionTag.associate({ Transaction, Tag });

// Sync models if necessary
sequelize
  .sync()
  .then(() => {
    console.log("Models synchronized successfully.");
  })
  .catch((error: any) => {
    console.error("Error syncing models:", error);
  });
