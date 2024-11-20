import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize"; // Adjust the path based on your project structure

// Define attributes for the Tag model
interface TagAttributes {
  id: string; // UUID
  title: string; // Title of the tag
  createdAt?: Date; // Optional, auto-generated
  updatedAt?: Date; // Optional, auto-generated
}

// Define the creation attributes
interface TagCreationAttributes
  extends Optional<TagAttributes, "id" | "createdAt" | "updatedAt"> {}

// Define the Tag model
export class Tag
  extends Model<TagAttributes, TagCreationAttributes>
  implements TagAttributes
{
  public id!: string; // UUID
  public title!: string; // Title of the tag
  public readonly createdAt!: Date; // Automatically set
  public readonly updatedAt!: Date; // Automatically set

  static associate(models: any) {
    // Association with Transaction model
    Tag.belongsToMany(models.Transaction, {
      through: "TransactionTag", // Join table for many-to-many relationship
      as: "transactions", // Alias for accessing transactions
      foreignKey: "tagId", // Foreign key in TransactionTag
    });
  }
}

// Initialize the Tag model
export const initTagModel = (sequelizeInstance: any) => {
  Tag.init(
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
        unique: true, // Ensure unique tag titles
      },
    },
    {
      sequelize: sequelizeInstance, // Pass the `sequelize` instance
      modelName: "Tag",
      tableName: "Tags",
      timestamps: true, // Enable createdAt and updatedAt
    }
  );
};

export {  TagAttributes, TagCreationAttributes };
