import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize"; // Adjust the path as necessary
import { TransactionTag } from "./transactiontag";
import { Category } from "./category"; // Import the Category model
import { Account } from "./account";
import { Person } from "./person";
import { Tag } from "./tag";

// Define attributes for the Transaction model
interface TransactionAttributes {
  id: string;
  title: string;
  amount: number;
  date: Date;
  transactionType: string | null;
  status: boolean;
  categoryId?: string;
  accountId?: string;
  personId?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

// Define the creation attributes
interface TransactionCreationAttributes
  extends Optional<TransactionAttributes, "id" | "createdAt" | "updatedAt"> {
  title: string;
  date: Date;
  amount: number;
  tags?: string[];
}

// Define the Transaction model
class Transaction
  extends Model<TransactionAttributes, TransactionCreationAttributes>
  implements TransactionAttributes
{
  public id!: string;
  public title!: string;
  public amount!: number;
  public date!: Date;
  public transactionType!: string | null;
  public status!: boolean;
  public categoryId?: string;
  public accountId?: string;
  public personId?: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  // Define associations
  static associate(models: any) {
    Transaction.belongsTo(Category, {
      foreignKey: "categoryId",
      as: "category",
    });
    Transaction.belongsTo(Account, {
      foreignKey: "accountId",
      as: "account",
    });
    Transaction.belongsTo(Person, {
      foreignKey: "personId",
      as: "person",
    });
    Transaction.belongsToMany(Tag, {
      through: "TransactionTag",
      as: "tags",
      foreignKey: "transactionId",
    });
  }

  // Validation logic to handle required fields for creation and editing
  static validateCreation(values: any) {
    if (!values.title) {
      throw new Error("Title is required");
    }
    if (!values.date) {
      throw new Error("Date is required");
    }
    if (!values.amount) {
      throw new Error("Amount is required");
    }
  }

  static validateUpdate(values: any) {
    if (
      !values.title ||
      !values.date ||
      !values.amount ||
      !values.transactionType ||
      values.status === undefined
    ) {
      throw new Error("All fields are required for update");
    }
  }
}

// Initialize the Transaction model
const initTransactionModel = (sequelizeInstance: any) => {
  Transaction.init(
    {
      id: {
        type: DataTypes.UUID, // UUID type
        allowNull: false,
        primaryKey: true, // Primary key
        defaultValue: DataTypes.UUIDV4, // Automatically generate UUID
      },
      title: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      amount: {
        type: DataTypes.FLOAT,
        allowNull: false,
      },
      date: {
        type: DataTypes.DATE, // Correctly set to DATE
        allowNull: false,
      },
      transactionType: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      status: {
        type: DataTypes.BOOLEAN,
        allowNull: true, 
        defaultValue: false,
      },
      categoryId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "Categories", // References the Categories table
          key: "id",
        },
      },
      accountId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "Accounts", // References the Accounts table
          key: "id",
        },
      },
      personId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "Person", // References the Person table
          key: "id",
        },
      },
    },
    {
      sequelize: sequelizeInstance, // Pass the sequelize instance
      modelName: "Transaction", // Model name
      tableName: "Transactions", // Table name
      timestamps: true, // Enable timestamps for createdAt/updatedAt
      hooks: {
        beforeCreate: (transaction, options) => {
          Transaction.validateCreation(transaction);
        },
        beforeUpdate: (transaction, options) => {
          Transaction.validateUpdate(transaction);
        },
      },
    }
  );
};

export { Transaction, initTransactionModel };
