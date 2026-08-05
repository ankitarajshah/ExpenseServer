import { Category, CategoryCreationAttributes } from "../models/category";
import { Transaction } from "../models";
import { AppError } from "../utils/AppError";
import sequelize from "../config/sequelize";

export interface CategoryHierarchy {
  id: string;
  name: string;
  parentId: string | null;
  level: number;
  subcategories: CategoryHierarchy[];
}

const buildHierarchy = (categories: Category[]): CategoryHierarchy[] => {
  const map: { [key: string]: CategoryHierarchy } = {};
  const roots: CategoryHierarchy[] = [];

  categories.forEach((category) => {
    map[category.id] = {
      id: category.id,
      name: category.name,
      parentId: category.parentId || null,
      level: category.level,
      subcategories: [],
    };
  });

  categories.forEach((category) => {
    if (category.parentId) {
      map[category.parentId]?.subcategories.push(map[category.id]);
    } else {
      roots.push(map[category.id]);
    }
  });
  return roots;
};

const computeCategoryLevel = async (
  parentId: string | null
): Promise<number> => {
  if (!parentId) {
    return 1;
  }

  const maxLevelRecord = await Category.findAll({
    attributes: [[sequelize.fn("MAX", sequelize.col("level")), "maxLevel"]],
    where: { parentId },
  }).then((records) =>
    records.reduce((max, record) => {
      const level = record.get("maxLevel") as number;
      return level > max ? level : max;
    }, 0)
  );

  return (maxLevelRecord || 0) + 1;
};

export const getAllCategories = async (limit?: number, offset?: number) => {
  try {
    const categories = await Category.findAll({
      include: [{ as: "subcategories", model: Category }],
      limit,
      offset,
    });

    return buildHierarchy(categories);
  } catch (error) {
    throw new Error(
      "Error fetching categories: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

export const getCategoryById = async (
  id: string,
  includeSubcategories: boolean = false
) => {
  try {
    const category = await Category.findOne({
      where: { id },
      include: includeSubcategories
        ? [
            {
              model: Category,
              as: "subcategories",
            },
          ]
        : [],
    });
    return category;
  } catch (error) {
    throw new Error(
      "Error fetching single category: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

export const findCategoriesWithParent = async () => {
  try {
    return await Category.findAll({
      include: [
        {
          model: Category,
          as: "subcategories",
          required: false,
          attributes: ["id", "name", "parentId", "level"],
          include: [{ model: Category, as: "subcategories" }],
        },
      ],
      order: [
        ["level", "ASC"],
        ["name", "ASC"],
      ],
    });
  } catch (error) {
    throw new Error(
      "Error fetching categories with parent relationships: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

export const getCategoriesWithSubcategories = async () => {
  try {
    const categories = await Category.findAll({
      attributes: [
        "id",
        "name",
        "parentId",
        "level",
        "createdAt",
        "updatedAt",
      ],
      include: [
        {
          model: Category,
          as: "subcategories",
          attributes: [
            "id",
            "name",
            "parentId",
            "level",
            "createdAt",
            "updatedAt",
          ],
        },
      ],
    });
    return categories;
  } catch (error) {
    throw new Error(
      "Error fetching categories with subcategories: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

export const fetchCategoriesWithSubcategoriesRaw = async () => {
  try {
    const [results] = await sequelize.query(`
      SELECT
          c.id, c.name, c.parentId, c.level, c.createdAt, c.updatedAt,
          sc.id AS subcategory_id, sc.name AS subcategory_name,
          sc.parentId AS subcategory_parentId, sc.level AS subcategory_level,
          sc.createdAt AS subcategory_createdAt, sc.updatedAt AS subcategory_updatedAt
      FROM Categories c
      LEFT OUTER JOIN Categories sc ON c.id = sc.parentId;
    `);
    return results;
  } catch (error) {
    throw new Error(
      "Error fetching categories with parent relationships: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

export const getCategoryHierarchy = async () => {
  try {
    const categories = await Category.findAll({ raw: true });
    return buildHierarchy(categories);
  } catch (error) {
    throw new Error(
      "Error fetching category hierarchy: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

export const createCategory = async (
  categoryData: Partial<CategoryCreationAttributes>
) => {
  if (!categoryData.name) {
    throw new AppError("Name is required to create a category.", 400);
  }

  try {
    const parentCategory = categoryData.parentId
      ? await Category.findByPk(categoryData.parentId)
      : null;

    const level = parentCategory
      ? await computeCategoryLevel(parentCategory.id)
      : 1;

    const category = await Category.create({
      ...categoryData,
      level,
    } as CategoryCreationAttributes);

    return category;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new Error(
      "Error creating category: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

export const createSubSubCategory = async (
  subSubCategoryData: Partial<CategoryCreationAttributes>
) => {
  if (!subSubCategoryData.name) {
    throw new AppError("Name is required to create a sub-subcategory.", 400);
  }

  try {
    const parentSubCategory = subSubCategoryData.parentId
      ? await Category.findByPk(subSubCategoryData.parentId)
      : null;

    if (!parentSubCategory) {
      throw new AppError(
        "Parent sub-category not found. Please provide a valid parent category ID.",
        400
      );
    }

    const level = await computeCategoryLevel(parentSubCategory.id);

    const subSubCategory = await Category.create({
      ...subSubCategoryData,
      level,
    } as CategoryCreationAttributes);

    return subSubCategory;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new Error(
      "Error creating sub-subcategory: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

export const updateCategory = async (
  id: string,
  categoryData: Partial<CategoryCreationAttributes>
) => {
  try {
    const category = await Category.findByPk(id);

    if (!category) {
      throw new AppError(`Category with ID ${id} not found.`, 404);
    }

    if (
      categoryData.parentId !== undefined &&
      category.parentId !== categoryData.parentId
    ) {
      if (categoryData.parentId === id) {
        throw new AppError("A category cannot be its own parent.", 400);
      }

      const parentCategory = await Category.findByPk(categoryData.parentId);

      if (!parentCategory) {
        throw new AppError(
          "Invalid parent category. Please provide a valid parent category ID.",
          400
        );
      }

      // Prevent circular references: walk up the ancestor chain of the
      // proposed new parent and reject if the category being updated is
      // found among its own ancestors (which would create a cycle).
      const visited = new Set<string>([parentCategory.id]);
      let ancestorId: string | null | undefined = parentCategory.parentId;
      while (ancestorId) {
        if (ancestorId === id) {
          throw new AppError(
            "Invalid parent category. This change would create a circular category reference.",
            400
          );
        }
        if (visited.has(ancestorId)) {
          // Existing corrupted cycle in the data; stop walking rather than loop forever.
          break;
        }
        visited.add(ancestorId);
        const ancestor: Category | null = await Category.findByPk(ancestorId);
        if (!ancestor) {
          break;
        }
        ancestorId = ancestor.parentId;
      }

      const newLevel = await computeCategoryLevel(categoryData.parentId);
      categoryData.level = newLevel;
    }

    await category.update(categoryData);
    return category;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new Error(
      "Error updating category: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

export const deleteCategory = async (id: string) => {
  try {
    const category = await Category.findByPk(id, {
      include: [{ model: Category, as: "subcategories" }],
    });

    if (!category) {
      throw new AppError(`Category with ID ${id} not found.`, 404);
    }

    const referencingTransactions = await Transaction.count({
      where: { categoryId: id },
    });
    if (referencingTransactions > 0) {
      throw new AppError(
        "This category is used by existing transactions and cannot be deleted.",
        400
      );
    }

    await category.destroy();
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new Error(
      "Error deleting category: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};
