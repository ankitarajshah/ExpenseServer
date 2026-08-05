import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";
import { Category } from "./category";
import { Account } from "./account";
import { Person } from "./person";
import { Tag } from "./tag";

interface TransactionAttributes {
  id: string;
  title: string;
  amount?: number | null;
  date: Date;
  transactionType: string | null;
  status: "completed" | "pending" | "later";
  categoryId?: string;
  accountId?: string;
  personId?: string;
  userId: string;
  createdAt?: Date;
  updatedAt?: Date;
}

interface TransactionCreationAttributes
  extends Optional<TransactionAttributes, "id" | "createdAt" | "updatedAt"> {
  title: string;
  date: Date;
  amount: number | null;
  tags?: string[];
}

class Transaction
  extends Model<TransactionAttributes, TransactionCreationAttributes>
  implements TransactionAttributes
{
  public id!: string;
  public title!: string;
  public amount?: number | null;
  public date!: Date;
  public transactionType!: string | null;
  public status!: "completed" | "pending" | "later";
  public categoryId?: string;
  public accountId?: string;
  public personId?: string;
  public userId!: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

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
    Transaction.belongsTo(models.User, {
      foreignKey: "userId",
      as: "user",
    });
  }

  static validateCreation(values: any) {
    if (!values.title) {
      throw new Error("Title is required");
    }
    if (!values.date) {
      throw new Error("Date is required");
    }
  }

  static validateUpdate(values: any) {
    if (!values.title || !values.date) {
      throw new Error("All fields are required for update");
    }
  }
}

const initTransactionModel = (sequelizeInstance: any) => {
  Transaction.init(
    {
      id: {
        type: DataTypes.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4,
      },
      title: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      amount: {
        type: DataTypes.FLOAT,
        allowNull: true,
      },
      date: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      transactionType: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM("completed", "pending", "later"),
        allowNull: false,
        defaultValue: "pending",
      },
      categoryId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "Categories",
          key: "id",
        },
      },
      accountId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "Accounts",
          key: "id",
        },
      },
      personId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "Person",
          key: "id",
        },
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "Users",
          key: "id",
        },
      },
    },
    {
      sequelize: sequelizeInstance,
      modelName: "Transaction",
      tableName: "Transactions",
      timestamps: true,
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
