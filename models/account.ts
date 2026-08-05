import { Model, DataTypes, Optional } from "sequelize";

import sequelize from "../config/sequelize";

interface AccountAttributes {
  id: string;
  name: string;
  accNumber: string;
  userId: string;
  createdAt?: Date;
  updatedAt?: Date;
}

interface AccountCreationAttributes
  extends Optional<AccountAttributes, "id" | "createdAt" | "updatedAt"> {}

export class Account
  extends Model<AccountAttributes, AccountCreationAttributes>
  implements AccountAttributes
{
  public id!: string;
  public name!: string;
  public accNumber!: string;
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

export const initAccountModel = (sequelizeInstance: any) => {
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
      accNumber: {
        type: DataTypes.STRING,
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
