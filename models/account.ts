import { Model, DataTypes, Optional } from "sequelize";

import sequelize from "../config/sequelize";

export type AccountType = "cash" | "bank" | "credit_card";

interface AccountAttributes {
  id: string;
  name: string;
  accountType: AccountType;
  accNumber: string | null;
  openingBalance: number;
  creditLimit: number | null;
  paymentDueDay: number | null;
  userId: string;
  createdAt?: Date;
  updatedAt?: Date;
}

interface AccountCreationAttributes
  extends Optional<
    AccountAttributes,
    | "id"
    | "accountType"
    | "accNumber"
    | "openingBalance"
    | "creditLimit"
    | "paymentDueDay"
    | "createdAt"
    | "updatedAt"
  > {}

export class Account
  extends Model<AccountAttributes, AccountCreationAttributes>
  implements AccountAttributes
{
  public id!: string;
  public name!: string;
  public accountType!: AccountType;
  public accNumber!: string | null;
  public openingBalance!: number;
  public creditLimit!: number | null;
  public paymentDueDay!: number | null;
  public userId!: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  static associate(models: any) {
    Account.hasMany(models.Transaction, {
      foreignKey: "accountId",
      as: "transactions",
    });
    Account.belongsTo(models.User, {
      foreignKey: "userId",
      as: "user",
    });
  }
}

export const initAccountModel = (sequelizeInstance: typeof sequelize) => {
  Account.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      accountType: {
        type: DataTypes.ENUM("cash", "bank", "credit_card"),
        allowNull: false,
        defaultValue: "bank",
      },
      accNumber: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      openingBalance: {
        type: DataTypes.FLOAT,
        allowNull: false,
        defaultValue: 0,
      },
      creditLimit: {
        type: DataTypes.FLOAT,
        allowNull: true,
      },
      paymentDueDay: {
        type: DataTypes.INTEGER,
        allowNull: true,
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
      modelName: "Account",
      tableName: "Accounts",
      timestamps: true,
      // Matches the composite unique index added in
      // migrations/20260805000005-scope-account-number-per-user.js —
      // account numbers are unique per user, not globally.
      indexes: [
        {
          unique: true,
          fields: ["userId", "accNumber"],
          name: "accounts_user_id_acc_number_unique",
        },
      ],
    }
  );
};

export { AccountAttributes, AccountCreationAttributes };
