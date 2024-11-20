// Person.ts
import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize"; // Adjust the path based on your project structure

// Define attributes for the Person model
interface PersonAttributes {
  id: string; // UUID
  name: string; // Name of the person
  createdAt?: Date; // Optional, auto-generated
  updatedAt?: Date; // Optional, auto-generated
}

// Define the creation attributes
interface PersonCreationAttributes
  extends Optional<PersonAttributes, "id" | "createdAt" | "updatedAt"> {}

// Define the Person model
export class Person
  extends Model<PersonAttributes, PersonCreationAttributes>
  implements PersonAttributes
{
  public id!: string; // UUID
  public name!: string; // Name of the person
  public readonly createdAt!: Date; // Automatically set by Sequelize
  public readonly updatedAt!: Date; // Automatically set by Sequelize

  // Associations
  static associate(models: any) {
    // Association with Transaction model
    Person.hasMany(models.Transaction, {
      foreignKey: "personId",
      as: "transactions", // Alias for accessing transactions
    });
  }
}

// Initialize the Person model
export const initPersonModel = (sequelizeInstance: any) => {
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
      sequelize: sequelizeInstance, // Pass the `sequelize` instance
      modelName: "Person",
      tableName: "Person", // Ensure this matches your migration/model name
      timestamps: true, // Automatically adds createdAt and updatedAt fields
    }
  );
};

export { PersonCreationAttributes };
