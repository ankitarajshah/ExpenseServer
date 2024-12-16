import { Request, Response } from "express";
import { CategoryService } from "../services/categoryService";
import { Category } from "../models";
const validateParentCategory = async (parentId: string) => {
  if (parentId) {
    const parentCategory = await CategoryService.getCategoryById(parentId);
    if (!parentCategory) {
      throw new Error("Parent category not found.");
    }
  }
};

export class CategoryController {
  static async getAllCategories(req: Request, res: Response) {
    try {
      const categories = await CategoryService.getAllCategories();
      res.status(200).json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Failed to fetch categories due to a server error." });
    }
  }

  static async fetchCategories(req: Request, res: Response) {
    try {
      const categories = await CategoryService.getCategoriesWithSubcategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Failed to fetch categories", error });
    }
  }

  static async getCategoryById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      if (!id) {
        return res.status(400).json({ message: "Category ID is required." });
      }
      const category = await CategoryService.getCategoryById(id);
      if (!category) {
        return res.status(404).json({ message: "Category not found." });
      }
      res.status(200).json(category);
    } catch (error) {
      console.error("Error fetching category by ID:", error);
      res.status(500)
        .json({ message: "Failed to fetch category due to a server error." });
    }
  }

  static async getHierarchy(req: Request, res: Response) {
    try {
      const hierarchy = await CategoryService.getCategoryHierarchy();
      res.status(200).json(hierarchy);
    } catch (error) {
      console.error("Error fetching category hierarchy:", error);
      res.status(500).json({ message: "Failed to fetch category hierarchy." });
    }
  }

  static async createCategory(req: Request, res: Response) {
    try {
      const { name, parentId } = req.body;

      // Validate required fields
      if (!name || typeof name !== "string") {
        return res
          .status(400)
          .json({ message: "Category name is required and must be a string." });
      }

      if (parentId && typeof parentId !== "string") {
        return res
          .status(400)
          .json({ message: "Parent ID must be a valid UUID string." });
      }
      // Check if parentId exists if provided
      await validateParentCategory(parentId);

      const category = await CategoryService.createCategory({ name, parentId });
      res.status(201).json(category);
    } catch (error) {
      console.error("Error creating category:", error);
      res
        .status(500)
        .json({ message: "Failed to create category due to a server error." });
    }
  }
  static async getCategoriesByParentId(parentId: string) {
    try {
      const categories = await Category.findAll({
        where: { parentId: parentId },
        include: [
          {
            model: Category,
            as: "children",
            attributes: ["id", "name", "parentId"],
          },
        ],
      });
  
      if (!categories.length) {
        throw new Error("No categories found for the given parent ID.");
      }
  
      return categories;
    } catch (error) {
      throw new Error(
        `Error fetching categories by parent ID:`
      );
    }
  }
  

  static async updateCategory(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { name, parentId } = req.body;

      // Validate ID and required fields
      if (!id) {
        return res.status(400).json({ message: "Category ID is required." });
      }

      if (!name || typeof name !== "string") {
        return res
          .status(400)
          .json({ message: "Category name is required and must be a string." });
      }

      if (parentId && typeof parentId !== "string") {
        return res
          .status(400)
          .json({ message: "Parent ID must be a valid UUID string." });
      }
      // Check if parentId exists if provided
      await validateParentCategory(parentId);
      const updatedCategory = await CategoryService.updateCategory(id, {
        name,
        parentId,
      });

      if (!updatedCategory) {
        return res.status(404).json({ message: "Category not found." });
      }

      res.status(200).json(updatedCategory);
    } catch (error) {
      console.error("Error updating category:", error);
      res
        .status(500)
        .json({ message: "Failed to update category due to a server error." });
    }
  }

  static async deleteCategory(req: Request, res: Response) {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({ message: "Category ID is required." });
      }

      // Check if the category exists before checking for subcategories
      const category = await CategoryService.getCategoryById(id);
      if (!category) {
        return res.status(404).json({ message: "Category not found." });
      }

      // Check if category has any subcategories before deleting
      const categoryWithSubcategories = await CategoryService.getCategoryById(
        id,
        true
      );
      if (
        categoryWithSubcategories &&
        categoryWithSubcategories.subcategories &&
        categoryWithSubcategories.subcategories.length > 0
      ) {
        return res.status(400).json({
          message: "Category has subcategories and cannot be deleted.",
        });
      }

      //  const result = await CategoryService.deleteCategory(id);

      //  if (result === 0) {
      //   return res.status(404).json({ message: "Category not found." });
      // }

      res.status(200).json({ message: "Category deleted successfully." });
    } catch (error) {
      console.error("Error deleting category:", error);
      res
        .status(500)
        .json({ message: "Failed to delete category due to a server error." });
    }
  }
}
