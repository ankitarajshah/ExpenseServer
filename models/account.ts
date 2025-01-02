// Account.ts
import { Model, DataTypes, Optional } from "sequelize";
// import sequelize from "../config/sequelize"; // Ensure this path is correct
import sequelize from "../config/sequelize";

interface AccountAttributes {
  id: string; // UUID
  name: string;
  accNumber: string;
  createdAt?: Date; // Optional, auto-generated
  updatedAt?: Date; // Optional, auto-generated
}

interface AccountCreationAttributes
  extends Optional<AccountAttributes, "id" | "createdAt" | "updatedAt"> {}

export class Account
  extends Model<AccountAttributes, AccountCreationAttributes>
  implements AccountAttributes
{
  public id!: string; // UUID
  public name!: string;
  public accNumber!: string;
  public readonly createdAt!: Date; // Automatically set
  public readonly updatedAt!: Date; // Automatically set

  static associate(models: any) {
    Account.hasMany(models.Transaction, {
      foreignKey: "accountId",
      as: "transactions", // Alias to access associated transactions
    });
  }
}

// Initialize the Account model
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
      sequelize: sequelizeInstance, // Pass the `sequelize` instance
      modelName: "Account",
      tableName: "Accounts",
      timestamps: true,
    }
  );
};

export { AccountAttributes, AccountCreationAttributes };
