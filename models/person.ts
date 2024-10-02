import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize"; // Ensure this path is correct

interface PersonAttributes {
  id: string; // UUID
  name: string;
  createdAt?: Date; // Optional, auto-generated
  updatedAt?: Date; // Optional, auto-generated
}

interface PersonCreationAttributes
  extends Optional<PersonAttributes, "id" | "createdAt" | "updatedAt"> {}

export class Person
  extends Model<PersonAttributes, PersonCreationAttributes>
  implements PersonAttributes
{
  public id!: string; // UUID
  public name!: string;
  public readonly createdAt!: Date; // Automatically set
  public readonly updatedAt!: Date; // Automatically set

  static associate(models: any) {
    // A Person can have many Transactions
    Person.hasMany(models.Transaction, {
      foreignKey: "personId", // Foreign key in the Transaction table
      as: "transactions", // Alias for the association
    });
  }
}

// Initialize the Person model
Person.init(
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
    modelName: "Person",
    tableName: "Persons", // Define the table name
    timestamps: true, // Enable timestamps
  }
);

export default Person;
