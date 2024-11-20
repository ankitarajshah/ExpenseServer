// category.ts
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
class Category
  extends Model<CategoryAttributes, CategoryCreationAttributes>
  implements CategoryAttributes
{
  public id!: string; // UUID
  public name!: string; // Category name
  public parentId?: string; // UUID for self-referencing
  public level!: number; // Level of the category
  public readonly createdAt!: Date; // Automatically set by Sequelize
  public readonly updatedAt!: Date; // Automatically set by Sequelize

  // Include the subcategories property for TypeScript
  public subcategories?: Category[]; // Optional: Array of subcategories

  // Associations
  static associate(models: any) {
    console.log("Associating models...");

    // Check models here
    console.log(models);

    // Self-referential association for subcategories
    Category.hasMany(models.Category, {
      foreignKey: "parentId", // Foreign key in subcategory pointing to parent
      as: "subcategories", // Alias for accessing subcategories
    });

    // Define the belongsTo association for parent categories
    Category.belongsTo(models.Category, {
      foreignKey: "parentId", // Same foreign key to refer to the parent
      as: "parent", // Alias for accessing the parent category
    });

    // Association with Transaction model
    Category.hasMany(models.Transaction, {
      foreignKey: "categoryId", // Foreign key in Transaction pointing to Category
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
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "Categories", // Self-reference for hierarchical structure
          key: "id",
        },
      },
      level: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
    },
    {
      sequelize: sequelizeInstance,
      modelName: "Category",
      tableName: "Categories",
      timestamps: true,
    }
  );
};

export { Category, initCategoryModel, CategoryCreationAttributes };
