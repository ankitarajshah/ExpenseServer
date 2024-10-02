import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize"; // Ensure this path is correct

interface AccountAttributes {
  id: string; // UUID
  name: string;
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
  public readonly createdAt!: Date; // Automatically set
  public readonly updatedAt!: Date; // Automatically set

  // Define associations here
  static associate(models: any) {
    // An Account can have many Transactions
    Account.hasMany(models.Transaction, {
      foreignKey: "accountId",
      as: "transactions",
    });
  }
  
}

// Initialize the Account model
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
  },
  {
    sequelize, // Pass the `sequelize` instance
    modelName: "Account",
    tableName: "Accounts",
    timestamps: true, // Automatically manage createdAt and updatedAt
  }
);

export default Account;
