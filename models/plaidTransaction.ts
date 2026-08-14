import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";

interface PlaidTransactionAttributes {
  id: string;
  userId: string;
  plaidItemId: string;
  plaidTransactionId: string;
  accountName: string | null;
  name: string;
  amount: number;
  isoCurrencyCode: string | null;
  date: string;
  pending: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

interface PlaidTransactionCreationAttributes
  extends Optional<
    PlaidTransactionAttributes,
    "id" | "accountName" | "isoCurrencyCode" | "pending" | "createdAt" | "updatedAt"
  > {}

class PlaidTransaction
  extends Model<PlaidTransactionAttributes, PlaidTransactionCreationAttributes>
  implements PlaidTransactionAttributes
{
  public id!: string;
  public userId!: string;
  public plaidItemId!: string;
  public plaidTransactionId!: string;
  public accountName!: string | null;
  public name!: string;
  public amount!: number;
  public isoCurrencyCode!: string | null;
  public date!: string;
  public pending!: boolean;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  static associate(models: any) {
    PlaidTransaction.belongsTo(models.User, {
      foreignKey: "userId",
      as: "user",
    });
    PlaidTransaction.belongsTo(models.PlaidItem, {
      foreignKey: "plaidItemId",
      as: "item",
    });
  }
}

const initPlaidTransactionModel = (sequelizeInstance: typeof sequelize) => {
  PlaidTransaction.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "Users",
          key: "id",
        },
      },
      plaidItemId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "PlaidItems",
          key: "id",
        },
      },
      plaidTransactionId: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      accountName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      amount: {
        type: DataTypes.FLOAT,
        allowNull: false,
      },
      isoCurrencyCode: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      pending: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
    },
    {
      sequelize: sequelizeInstance,
      modelName: "PlaidTransaction",
      tableName: "PlaidTransactions",
      timestamps: true,
    }
  );
};

export {
  PlaidTransaction,
  initPlaidTransactionModel,
  PlaidTransactionAttributes,
  PlaidTransactionCreationAttributes,
};
