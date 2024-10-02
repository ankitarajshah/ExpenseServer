import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";

// Define attributes for the Transaction model
interface TransactionAttributes {
  id: string; // UUID
  title: string;
  amount: number;
  date: string; // Date in string format
  type: "credit" | "debit"; // Enum values
  description?: string; // Optional
  categoryId?: string; // Optional foreign key
  accountId?: string; // Optional foreign key
  personId?: string; // Optional foreign key
  createdAt?: Date; // Optional, auto-generated
  updatedAt?: Date; // Optional, auto-generated
}

// Define the creation attributes, marking some fields as optional
interface TransactionCreationAttributes
  extends Optional<TransactionAttributes, "id" | "createdAt" | "updatedAt"> {}

// Define the Transaction model
class Transaction extends Model<TransactionAttributes, TransactionCreationAttributes>
  implements TransactionAttributes {
  public id!: string; // UUID
  public title!: string;
  public amount!: number;
  public date!: string; // Date in string format
  public type!: "credit" | "debit"; // Enum values
  public description?: string; // Optional
  public categoryId?: string; // Optional
  public accountId?: string; // Optional
  public personId?: string; // Optional
  public readonly createdAt!: Date; // Automatically set by Sequelize
  public readonly updatedAt!: Date; // Automatically set by Sequelize

  // Define associations
  static associate(models: any) {
    Transaction.belongsTo(models.Category, {
      foreignKey: "categoryId",
      as: "category",
    });
    Transaction.belongsTo(models.Account, {
      foreignKey: "accountId",
      as: "account",
    });
    Transaction.belongsTo(models.Person, {
      foreignKey: "personId",
      as: "person",
    });
    Transaction.belongsToMany(models.Tag, {
      through: "TransactionTag",
      as: "tags",
      foreignKey: "transactionId",
    });
  }
}

// Initialize the Transaction model
const initTransactionModel = (sequelize: any) => {
  Transaction.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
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
        type: DataTypes.STRING, // Consider using DataTypes.DATE for date storage
        allowNull: false,
      },
      type: {
        type: DataTypes.ENUM("credit", "debit"),
        allowNull: false,
      },
      description: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      categoryId: {
        type: DataTypes.UUID, // Change to UUID
        allowNull: true,
        references: {
          model: "Categories", // Ensure this matches your Category model
          key: "id",
        },
      },
      accountId: {
        type: DataTypes.UUID, // Change to UUID
        allowNull: true,
        references: {
          model: "Accounts", // Ensure this matches your Account model
          key: "id",
        },
      },
      personId: {
        type: DataTypes.UUID, // Change to UUID
        allowNull: true,
        references: {
          model: "Persons", // Ensure this matches your Person model
          key: "id",
        },
      },
    },
    {
      sequelize,
      modelName: "Transaction",
      tableName: "Transactions",
      timestamps: true,
    }
  );
};

export { Transaction, initTransactionModel };
