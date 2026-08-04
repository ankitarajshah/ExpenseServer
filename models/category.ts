import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";
interface CategoryAttributes {
  id: string; 
  name: string; 
  parentId?: string;
  level: number; 
  createdAt?: Date; 
  updatedAt?: Date; 
}

interface CategoryCreationAttributes
  extends Optional<CategoryAttributes, "id" | "createdAt" | "updatedAt"> {}


class Category
  extends Model<CategoryAttributes, CategoryCreationAttributes>
  implements CategoryAttributes
{
  public id!: string;
  public name!: string;
  public parentId?: string;
  public level!: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  public subcategories?: Category[];

  static associate(models: any) {
    Category.hasMany(models.Category, {
      foreignKey: "parentId",
      as: "subcategories",
    });

    Category.belongsTo(models.Category, {
      foreignKey: "parentId",
      as: "parent",
    });

    Category.hasMany(models.Transaction, {
      foreignKey: "categoryId",
      as: "transactions",
    });
  }

  static async updateDescendantLevels(
    parentId: string,
    parentLevel: number,
    visited: Set<string> = new Set(),
    depth: number = 0
  ) {
    // Defense in depth: even though callers should prevent parent/descendant
    // cycles from being created, guard against unbounded recursion here too
    // (visited-set catches cycles, depth cap is a hard backstop).
    const MAX_DEPTH = 100;
    if (visited.has(parentId) || depth > MAX_DEPTH) {
      return;
    }
    visited.add(parentId);

    const subcategories = await Category.findAll({ where: { parentId } });
    for (const subcategory of subcategories) {
      (subcategory as Category).level = parentLevel + 1;
      await (subcategory as Category).save();
      await Category.updateDescendantLevels(
        (subcategory as Category).id,
        (subcategory as Category).level,
        visited,
        depth + 1
      );
    }
  }
}

const initCategoryModel = (sequelizeInstance: typeof sequelize) => {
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
          model: "Categories",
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

  Category.addHook("beforeCreate", async (category: Category) => {
    if (category.parentId) {
      const parentCategory = await Category.findByPk(category.parentId);

      if (!parentCategory) {
        throw new Error("Parent category does not exist");
      }

      if (parentCategory.id === category.id) {
        throw new Error("A category cannot be its own parent");
      }

      (category as Category).level = parentCategory.level + 1;
    } else {
      (category as Category).level = 1;
    }
  });

  Category.addHook("beforeUpdate", async (category: Category) => {
    if (category.changed("parentId")) {
      if (category.parentId) {
        const parentCategory = await Category.findByPk(category.parentId);

        if (!parentCategory) {
          throw new Error("Parent category does not exist");
        }

        if (parentCategory.id === category.id) {
          throw new Error("A category cannot be its own parent");
        }

        category.level = parentCategory.level + 1;
      } else {
        category.level = 1;
      }
    }
  });

  Category.addHook("afterUpdate", async (category: Category) => {
    await Category.updateDescendantLevels(category.id, category.level);
  });

  const MAX_LEVEL = 10;
  Category.addHook("beforeCreate", (category) => {
    if ((category as Category).level > MAX_LEVEL) {
      throw new Error(`Hierarchy depth cannot exceed ${MAX_LEVEL}`);
    }
  });
  Category.addHook("beforeUpdate", (category) => {
    if ((category as Category).level > MAX_LEVEL) {
      throw new Error(`Hierarchy depth cannot exceed ${MAX_LEVEL}`);
    }
  });
};

export { Category, initCategoryModel, CategoryCreationAttributes };
