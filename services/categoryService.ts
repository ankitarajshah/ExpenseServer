import { Category, CategoryCreationAttributes } from "../models/category";
import { Transaction, Budget } from "../models";
import { AppError } from "../utils/AppError";
import sequelize from "../config/sequelize";

const MAX_CATEGORY_NAME_LENGTH = 100;

// Neither the model (no `unique` index) nor the controller enforce this —
// only the client's own in-memory duplicate check did, which a second tab
// or a direct API call bypasses entirely. Scoped by (userId, parentId), not
// globally, since e.g. a top-level "Food" and a "Food" subcategory under
// "Restaurants" are legitimately different real-world categories.
const assertUniqueName = async (
  name: string,
  parentId: string | null | undefined,
  userId: string,
  excludeId?: string
) => {
  const existing = await Category.findOne({
    where: { name, parentId: parentId ?? null, userId },
  });
  if (existing && existing.id !== excludeId) {
    throw new AppError("A category with this name already exists here.", 400);
  }
};

// Trimmed, bounded, and never empty-after-trim — the controller's own
// `!name` check only catches a fully-empty string, not `"   "` or names long
// enough to be a paste-error.
const normalizeName = (name: string): string => {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new AppError("Category name cannot be blank.", 400);
  }
  if (trimmed.length > MAX_CATEGORY_NAME_LENGTH) {
    throw new AppError(
      `Category name cannot be longer than ${MAX_CATEGORY_NAME_LENGTH} characters.`,
      400
    );
  }
  return trimmed;
};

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
  parentId: string | null,
  userId: string
): Promise<number> => {
  if (!parentId) {
    return 1;
  }

  const maxLevelRecord = await Category.findAll({
    attributes: [[sequelize.fn("MAX", sequelize.col("level")), "maxLevel"]],
    where: { parentId, userId },
  }).then((records) =>
    records.reduce((max, record) => {
      const level = record.get("maxLevel") as number;
      return level > max ? level : max;
    }, 0)
  );

  return (maxLevelRecord || 0) + 1;
};

// Returns `categoryId` itself plus every descendant subcategory id
// (recursive, cycle-safe via a visited set — same BFS shape as the model's
// updateDescendantLevels). Used by budgets: a budget on a parent category
// should aggregate spending from its subcategories too, not just
// transactions tagged with that exact category id.
export const getDescendantCategoryIds = async (
  categoryId: string,
  userId: string
): Promise<string[]> => {
  const ids = [categoryId];
  const visited = new Set<string>([categoryId]);
  let frontier = [categoryId];

  while (frontier.length > 0) {
    const children = await Category.findAll({
      where: { parentId: frontier, userId },
      attributes: ["id"],
    });

    frontier = [];
    for (const child of children) {
      if (!visited.has(child.id)) {
        visited.add(child.id);
        ids.push(child.id);
        frontier.push(child.id);
      }
    }
  }

  return ids;
};

export const getAllCategories = async (
  userId: string,
  limit?: number,
  offset?: number
) => {
  try {
    const categories = await Category.findAll({
      where: { userId },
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
  userId: string,
  includeSubcategories: boolean = false
) => {
  try {
    const category = await Category.findOne({
      where: { id, userId },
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

export const findCategoriesWithParent = async (userId: string) => {
  try {
    return await Category.findAll({
      where: { userId },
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

export const getCategoriesWithSubcategories = async (userId: string) => {
  try {
    const categories = await Category.findAll({
      where: { userId },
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

export const fetchCategoriesWithSubcategoriesRaw = async (userId: string) => {
  try {
    const [results] = await sequelize.query(
      `
      SELECT
          c.id, c.name, c.parentId, c.level, c.createdAt, c.updatedAt,
          sc.id AS subcategory_id, sc.name AS subcategory_name,
          sc.parentId AS subcategory_parentId, sc.level AS subcategory_level,
          sc.createdAt AS subcategory_createdAt, sc.updatedAt AS subcategory_updatedAt
      FROM Categories c
      LEFT OUTER JOIN Categories sc ON c.id = sc.parentId
      WHERE c.userId = :userId;
    `,
      { replacements: { userId } }
    );
    return results;
  } catch (error) {
    throw new Error(
      "Error fetching categories with parent relationships: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

export const getCategoryHierarchy = async (userId: string) => {
  try {
    const categories = await Category.findAll({ where: { userId }, raw: true });
    return buildHierarchy(categories);
  } catch (error) {
    throw new Error(
      "Error fetching category hierarchy: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

export const createCategory = async (
  categoryData: Partial<CategoryCreationAttributes>,
  userId: string
) => {
  if (!categoryData.name) {
    throw new AppError("Name is required to create a category.", 400);
  }
  const name = normalizeName(categoryData.name);
  await assertUniqueName(name, categoryData.parentId, userId);

  try {
    // Scoped by userId — a parentId belonging to another tenant is treated
    // as "doesn't exist" (see the model's beforeCreate hook, which enforces
    // this same check again at the DB layer as the real guarantee; this
    // lookup here only decides the new category's level).
    const parentCategory = categoryData.parentId
      ? await Category.findOne({ where: { id: categoryData.parentId, userId } })
      : null;

    const level = parentCategory
      ? await computeCategoryLevel(parentCategory.id, userId)
      : 1;

    // `userId` last so it always wins over anything a client tried to set
    // in the request body — ownership is server-decided, never client-supplied.
    // `name` overridden with the trimmed version so a leading/trailing-space
    // variant can't slip past assertUniqueName's exact-match check above.
    const category = await Category.create({
      ...categoryData,
      name,
      level,
      userId,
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
  subSubCategoryData: Partial<CategoryCreationAttributes>,
  userId: string
) => {
  if (!subSubCategoryData.name) {
    throw new AppError("Name is required to create a sub-subcategory.", 400);
  }

  try {
    const parentSubCategory = subSubCategoryData.parentId
      ? await Category.findOne({
          where: { id: subSubCategoryData.parentId, userId },
        })
      : null;

    if (!parentSubCategory) {
      throw new AppError(
        "Parent sub-category not found. Please provide a valid parent category ID.",
        400
      );
    }

    const level = await computeCategoryLevel(parentSubCategory.id, userId);

    const subSubCategory = await Category.create({
      ...subSubCategoryData,
      level,
      userId,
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
  categoryData: Partial<CategoryCreationAttributes>,
  userId: string
) => {
  try {
    const category = await Category.findOne({ where: { id, userId } });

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

      // Explicit null means "make this a top-level category" — there's no
      // parent to look up or walk ancestors from. Previously this fell
      // through to the lookup below regardless, which searched for a
      // category with id=null, always failed, and rejected the move to
      // top-level with a false "invalid parent category" error.
      if (categoryData.parentId === null) {
        categoryData.level = 1;
      } else {
        const parentCategory = await Category.findOne({
          where: { id: categoryData.parentId, userId },
        });

        if (!parentCategory) {
          throw new AppError(
            "Invalid parent category. Please provide a valid parent category ID.",
            400
          );
        }

        // Prevent circular references: walk up the ancestor chain of the
        // proposed new parent and reject if the category being updated is
        // found among its own ancestors (which would create a cycle). Scoped
        // by userId at each step for the same cross-tenant-leak reason as
        // the model hooks.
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
          const ancestor: Category | null = await Category.findOne({
            where: { id: ancestorId, userId },
          });
          if (!ancestor) {
            break;
          }
          ancestorId = ancestor.parentId;
        }

        categoryData.level = await computeCategoryLevel(categoryData.parentId, userId);
      }
    }

    if (categoryData.name !== undefined) {
      categoryData.name = normalizeName(categoryData.name);
      const effectiveParentId =
        categoryData.parentId !== undefined ? categoryData.parentId : category.parentId;
      await assertUniqueName(categoryData.name, effectiveParentId, userId, id);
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

export const deleteCategory = async (id: string, userId: string) => {
  try {
    const category = await Category.findOne({
      where: { id, userId },
      include: [{ model: Category, as: "subcategories" }],
    });

    if (!category) {
      throw new AppError(`Category with ID ${id} not found.`, 404);
    }

    const referencingTransactions = await Transaction.count({
      where: { categoryId: id, userId },
    });
    if (referencingTransactions > 0) {
      throw new AppError(
        "This category is used by existing transactions and cannot be deleted.",
        400
      );
    }

    const referencingBudgets = await Budget.count({
      where: { categoryId: id, userId },
    });
    if (referencingBudgets > 0) {
      throw new AppError(
        "This category is used by an existing budget and cannot be deleted.",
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
