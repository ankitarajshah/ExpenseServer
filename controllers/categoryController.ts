import { Request, Response } from "express";
import { CategoryService } from "../services/categoryService";

export class CategoryController {
  static async getAllCategories(req: Request, res: Response) {
    try {
      const categories = await CategoryService.getAllCategories();
      res.status(200).json(categories);
    } catch (error) {
      res.status(500).json({ message: (error as Error).message });
    }
  }

  static async getCategoryById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const category = await CategoryService.getCategoryById(id);
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.status(200).json(category);
    } catch (error) {
      res.status(500).json({ message: (error as Error).message });
    }
  }

  static async createCategory(req: Request, res: Response) {
    try {
      const categoryData = req.body;
      // Basic validation
      if (!categoryData.name) {
        return res.status(400).json({ message: "Category name is required." });
      }
      const category = await CategoryService.createCategory(categoryData);
      res.status(201).json(category);
    } catch (error) {
      res.status(500).json({ message: (error as Error).message });
    }
  }

  static async updateCategory(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const categoryData = req.body;
      // Basic validation
      if (!categoryData.name) {
        return res.status(400).json({ message: "Category name is required." });
      }
      const updatedCategory = await CategoryService.updateCategory(id, categoryData);
      res.status(200).json(updatedCategory);
    } catch (error) {
      res.status(500).json({ message: (error as Error).message });
    }
  }

  static async deleteCategory(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const result = await CategoryService.deleteCategory(id);
      if (result === 0) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.status(200).json({ message: "Category deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: (error as Error).message });
    }
  }
}
