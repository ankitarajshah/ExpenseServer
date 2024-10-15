import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";

// Define attributes for the Category model
interface CategoryAttributes {
  id: string; // UUID
  name: string; // Category name
  parentId?: string; // UUID for self-referencing
  level: number; // Level of the category
  createdAt?: Date; // Optional, auto-generated
  updatedAt?: Date; // Optional, auto-generated
}

// Define the creation attributes
interface CategoryCreationAttributes
  extends Optional<CategoryAttributes, "id" | "createdAt" | "updatedAt"> {}

// Define the Category model
class Category extends Model<CategoryAttributes, CategoryCreationAttributes>
  implements CategoryAttributes {
  public id!: string; // UUID
  public name!: string; // Category name
  public parentId?: string; // UUID for self-referencing
  public level!: number; // Level of the category
  public readonly createdAt!: Date; // Automatically set by Sequelize
  public readonly updatedAt!: Date; // Automatically set by Sequelize

  // Associations
  static associate(models: any) {
    // Self-referential association for subcategories
    Category.hasMany(models.Category, {
      foreignKey: "parentId",
      as: "subcategories", // Alias for accessing subcategories
    });
    // Association with Transaction model
    Category.hasMany(models.Transaction, {
      foreignKey: "categoryId",
      as: "transactions", // Alias for accessing transactions
    });
  }
}

// Initialize the Category model
const initCategoryModel = (sequelizeInstance: any) => {
  Category.init(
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
      parentId: {
        type: DataTypes.UUID, // Using UUID for parentId
        allowNull: true,
        references: {
          model: "Categories", // Self-reference for hierarchical structure
          key: "id",
        },
      },
      level: {
        type: DataTypes.INTEGER, // Level of the category
        allowNull: false, // Level cannot be null
      },
    },
    {
      sequelize: sequelizeInstance,
      modelName: "Category",
      tableName: "Categories",
      timestamps: true, // Enable createdAt and updatedAt
    }
  );
};

export { Category, initCategoryModel };
