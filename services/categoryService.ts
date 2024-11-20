// import { Category, CategoryCreationAttributes } from "../models/category";
// import sequelize from "../config/sequelize";

// export class CategoryService {
//   // Fetch all categories with subcategories, with optional pagination
//   static async getAllCategories(limit?: number, offset?: number) {
//     try {
//       const categories = await Category.findAll({
//         include: [{ as: "subcategories", model: Category }],
//         limit,
//         offset,
//       });
//       console.log(categories, "categories service");
//       return categories;
//     } catch (error) {
//       throw new Error(
//         "Error fetching categories: " +
//           (error instanceof Error ? error.message : "Unknown error")
//       );
//     }
//   }

//   // Fetch a single category by ID
//   static async getCategoryById(id: string) {
//     try {
//       const category = await Category.findByPk(id, {
//         include: [{ as: "subcategories", model: Category }],
//       });
//       if (!category) {
//         throw new Error("Category not found");
//       }
//       console.log(category, "one category");
//       return category;
//     } catch (error) {
//       throw new Error(
//         "Error fetching single category: " +
//           (error instanceof Error ? error.message : "Unknown error")
//       );
//     }
//   }

//   // Helper function to compute the level of the category
//   private static async computeCategoryLevel(
//     parentId: string | null
//   ): Promise<number> {
//     // If there is no parent, this is a top-level category
//     if (!parentId) {
//       return 1; // Level 1 for top-level categories
//     }

//     // Find the maximum level of categories that share the same parent
//     const maxLevelRecord = await Category.findOne({
//       attributes: [[sequelize.fn("MAX", sequelize.col("level")), "maxLevel"]],
//       where: { parentId }, // Check under the same parent
//     });

//     // Calculate the new level based on the maximum level found
//     const maxLevel = maxLevelRecord?.get("maxLevel") as number;

//     // Return maxLevel + 1 or 1 if maxLevel is null
//     return (maxLevel || 0) + 1;
//   }

//   // Create a new category with dynamic level assignment
//   static async createCategory(
//     categoryData: Partial<CategoryCreationAttributes>
//   ) {
//     if (!categoryData.name) {
//       throw new Error("Name is required to create a category.");
//     }

//     try {
//       const level = await this.computeCategoryLevel(
//         categoryData.parentId || null
//       );

//       const category = await Category.create({
//         ...categoryData,
//         level, // Assign the dynamically calculated level here
//       } as CategoryCreationAttributes);

//       console.log(category, "created category");
//       return category;
//     } catch (error) {
//       throw new Error(
//         "Error creating category: " +
//           (error instanceof Error ? error.message : "Unknown error")
//       );
//     }
//   }

//   // Update an existing category, including updating its level dynamically if parentId changes
//   static async updateCategory(
//     id: string,
//     categoryData: Partial<CategoryCreationAttributes>
//   ) {
//     try {
//       const category = await Category.findByPk(id);
//       if (!category) {
//         throw new Error("Category not found");
//       }

//       // If parentId is being updated, recalculate the level
//       if (
//         categoryData.parentId &&
//         categoryData.parentId !== category.parentId
//       ) {
//         const newLevel = await this.computeCategoryLevel(categoryData.parentId);
//         categoryData.level = newLevel; // Update the level based on the new parent
//       } else {
//         // If no parent change, retain the existing level
//         categoryData.level = category.level;
//       }

//       await category.update(categoryData);
//       console.log(category, "updated category");
//       return category;
//     } catch (error) {
//       throw new Error(
//         "Error updating category: " +
//           (error instanceof Error ? error.message : "Unknown error")
//       );
//     }
//   }

//   // Delete a category by ID
//   static async deleteCategory(id: string) {
//     try {
//       const category = await Category.findByPk(id);
//       if (!category) {
//         throw new Error("Category not found");
//       }

//       // Optionally check for subcategories or handle deletion logic here

//       const result = await Category.destroy({ where: { id } });
//       return result; // Returns number of rows deleted
//     } catch (error) {
//       throw new Error(
//         "Error deleting category: " +
//           (error instanceof Error ? error.message : "Unknown error")
//       );
//     }
//   }
// }
import { Category, CategoryCreationAttributes } from "../models/category";
import sequelize from "../config/sequelize";
import { Category as CategoryModel } from "../models/category";

// Define a type for the structured category
interface CategoryHierarchy {
  id: string;
  name: string;
  parentId: string | null;
  level: number;
  subcategories: CategoryHierarchy[]; // Recursive type definition
}
export class CategoryService {
  // Fetch all categories with subcategories, with optional pagination
  static async getAllCategories(limit?: number, offset?: number) {
    try {
      const categories = await Category.findAll({
        include: [{ as: "subcategories", model: Category }],
        limit,
        offset,
      });
      console.log(categories, "categories service");
      return this.buildHierarchy(categories);
    } catch (error) {
      throw new Error(
        "Error fetching categories: " +
          (error instanceof Error ? error.message : "Unknown error")
      );
    }
  }

  // Fetch a single category by ID
  static async getCategoryById(id: string) {
    try {
      const category = await Category.findByPk(id, {
        include: [{ as: "subcategories", model: Category }],
      });
      if (!category) {
        throw new Error("Category not found");
      }
      console.log(category, "one category");
      return category;
    } catch (error) {
      throw new Error(
        "Error fetching single category: " +
          (error instanceof Error ? error.message : "Unknown error")
      );
    }
  }

  // Helper function to build the hierarchical structure
  private static buildHierarchy(
    categories: CategoryModel[]
  ): CategoryHierarchy[] {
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
        map[category.parentId].subcategories.push(map[category.id]);
      } else {
        roots.push(map[category.id]);
      }
    });
    console.log(roots);
    return roots;
  }
  // Helper function to compute the level of the category
  private static async computeCategoryLevel(
    parentId: string | null
  ): Promise<number> {
    // If there is no parent, this is a top-level category
    if (!parentId) {
      return 1; // Level 1 for top-level categories
    }

    // Find the maximum level of categories that share the same parent
    const maxLevelRecord = await Category.findOne({
      attributes: [[sequelize.fn("MAX", sequelize.col("level")), "maxLevel"]],
      where: { parentId }, // Check under the same parent
    });

    // Calculate the new level based on the maximum level found
    const maxLevel = maxLevelRecord?.get("maxLevel") as number;

    // Return maxLevel + 1 or 1 if maxLevel is null
    return (maxLevel || 0) + 1;
  }

  // Create a new category with dynamic level assignment
  static async createCategory(
    categoryData: Partial<CategoryCreationAttributes>
  ) {
    if (!categoryData.name) {
      throw new Error("Name is required to create a category.");
    }

    try {
      const level = await this.computeCategoryLevel(
        categoryData.parentId || null
      );

      const category = await Category.create({
        ...categoryData,
        level, // Assign the dynamically calculated level here
      } as CategoryCreationAttributes);

      // console.log(category, "created category");
      return category;
    } catch (error) {
      throw new Error(
        "Error creating category: " +
          (error instanceof Error ? error.message : "Unknown error")
      );
    }
  }

  // Update an existing category, including updating its level dynamically if parentId changes
  static async updateCategory(
    id: string,
    categoryData: Partial<CategoryCreationAttributes>
  ) {
    try {
      const category = await Category.findByPk(id);
      if (!category) {
        throw new Error("Category not found");
      }

      // If parentId is being updated, recalculate the level
      if (
        categoryData.parentId &&
        categoryData.parentId !== category.parentId
      ) {
        const newLevel = await this.computeCategoryLevel(categoryData.parentId);
        categoryData.level = newLevel; // Update the level based on the new parent
      } else {
        // If no parent change, retain the existing level
        categoryData.level = category.level;
      }

      await category.update(categoryData);
      console.log(category, "updated category");
      return category;
    } catch (error) {
      throw new Error(
        "Error updating category: " +
          (error instanceof Error ? error.message : "Unknown error")
      );
    }
  }

  // Delete a category by ID
  static async deleteCategory(id: string) {
    try {
      const category = await Category.findByPk(id);
      if (!category) {
        throw new Error("Category not found");
      }

      // Optionally check for subcategories or handle deletion logic here

      const result = await Category.destroy({ where: { id } });
      return result; // Returns number of rows deleted
    } catch (error) {
      throw new Error(
        "Error deleting category: " +
          (error instanceof Error ? error.message : "Unknown error")
      );
    }
  }
}
