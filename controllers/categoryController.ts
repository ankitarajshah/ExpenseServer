import { Request, Response } from "express";
import { CategoryService } from "../services/categoryService";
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
      res.status(500).json({ message: "Failed to fetch categories." });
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
      res.status(500).json({ message: "Failed to fetch category." });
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
      res.status(500).json({ message: "Failed to create category." });
    }
  }

  // Update an existing category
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
      res.status(500).json({ message: "Failed to update category." });
    }
  }

  // Delete a category
  static async deleteCategory(req: Request, res: Response) {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({ message: "Category ID is required." });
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
        return res
          .status(400)
          .json({
            message: "Category has subcategories and cannot be deleted.",
          });
      }

      const result = await CategoryService.deleteCategory(id);

      if (result === 0) {
        return res.status(404).json({ message: "Category not found." });
      }

      res.status(200).json({ message: "Category deleted successfully." });
    } catch (error) {
      console.error("Error deleting category:", error);
      res.status(500).json({ message: "Failed to delete category." });
    }
  }
}
