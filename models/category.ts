import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";
interface CategoryAttributes {
  id: string;
  name: string;
  // Nullable at the DB level (a top-level category has no parent) — `string
  // | undefined` alone doesn't let a query express "IS NULL" (only "omit
  // this field"), which is what a top-level-scoped lookup actually needs.
  parentId?: string | null;
  level: number;
  userId: string;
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
  public parentId?: string | null;
  public level!: number;
  public userId!: string;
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

    Category.belongsTo(models.User, {
      foreignKey: "userId",
      as: "user",
    });
  }

  static async updateDescendantLevels(
    parentId: string,
    parentLevel: number,
    userId: string,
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

    // Scoped by userId, not just parentId — without this, a descendant walk
    // could cross into another tenant's categories if two users' category
    // trees ever happened to share an id collision path (impossible with
    // UUIDs in practice, but the scoping is what makes this provably
    // tenant-isolated rather than merely usually-safe).
    const subcategories = await Category.findAll({ where: { parentId, userId } });
    for (const subcategory of subcategories) {
      (subcategory as Category).level = parentLevel + 1;
      await (subcategory as Category).save();
      await Category.updateDescendantLevels(
        (subcategory as Category).id,
        (subcategory as Category).level,
        userId,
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
      modelName: "Category",
      tableName: "Categories",
      timestamps: true,
    }
  );

  // Both hooks look up the parent scoped by the CHILD's own userId, not just
  // by id. Without that, a user could set parentId to another tenant's
  // category — findByPk alone can't tell whose category it is — and both
  // inherit its level and (via the association) implicitly read into
  // another user's data. Treating a cross-tenant parentId as "does not
  // exist" (the same message a genuinely missing id gets) avoids leaking
  // whether that id belongs to someone else.
  Category.addHook("beforeCreate", async (category: Category) => {
    if (category.parentId) {
      const parentCategory = await Category.findOne({
        where: { id: category.parentId, userId: category.userId },
      });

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
        const parentCategory = await Category.findOne({
          where: { id: category.parentId, userId: category.userId },
        });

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
    await Category.updateDescendantLevels(category.id, category.level, category.userId);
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
