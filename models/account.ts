import { Model, DataTypes, Optional } from "sequelize";

import sequelize from "../config/sequelize";

interface AccountAttributes {
  id: string;
  name: string;
  accNumber: string;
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
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  static associate(models: any) {
    Account.hasMany(models.Transaction, {
      foreignKey: "accountId",
      as: "transactions",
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
        unique: true,
      },
    },
    {
      sequelize: sequelizeInstance,
      modelName: "Account",
      tableName: "Accounts",
      timestamps: true,
    }
  );
};

export { AccountAttributes, AccountCreationAttributes };
