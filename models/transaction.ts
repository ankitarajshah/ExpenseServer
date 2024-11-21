import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";

// Define attributes for the Transaction model
interface TransactionAttributes {
  id: string;
  title: string;
  amount: number;
  date: Date; // Using Date type for better date handling
  type: "credit" | "debit";
  status: boolean;
  categoryId?: string;
  accountId?: string;
  personId?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

// Define the creation attributes
interface TransactionCreationAttributes
  extends Optional<TransactionAttributes, "id" | "createdAt" | "updatedAt"> {}

// Define the Transaction model
class Transaction
  extends Model<TransactionAttributes, TransactionCreationAttributes>
  implements TransactionAttributes
{
  public id!: string;
  public title!: string;
  public amount!: number;
  public date!: Date; // Ensure this is a Date type
  public type!: "credit" | "debit";
  public status!: boolean;
  public categoryId?: string;
  public accountId?: string;
  public personId?: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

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
        type: DataTypes.DATE, // Correctly set to DATE
        allowNull: false,
      },
      type: {
        type: DataTypes.ENUM("credit", "debit"),
        allowNull: false,
      },
      status: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      categoryId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "Categories", // Ensure this matches your Category model
          key: "id",
        },
      },
      accountId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "Accounts", // Ensure this matches your Account model
          key: "id",
        },
      },
      personId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "Person", // Ensure this matches your Person model
          key: "id",
        },
      },
    },
    {
      sequelize,
      modelName: "Transaction",
      tableName: "Transactions",
      timestamps: true, // Automatically adds createdAt and updatedAt fields
    }
  );
};

export { Transaction, initTransactionModel };
