import { Request, Response } from "express";
import * as CategoryService from "../services/categoryService";
import { Category } from "../models";
import { AppError } from "../utils/AppError";
const validateParentCategory = async (parentId: string, userId: string) => {
  if (parentId) {
    const parentCategory = await CategoryService.getCategoryById(parentId, userId);
    if (!parentCategory) {
      throw new AppError("Parent category not found.", 400);
    }
  }
};

export const getAllCategories = async (req: Request, res: Response) => {
  try {
    const categories = await CategoryService.getAllCategories(req.user!.id);
    res.status(200).json(categories);
  } catch (error) {
    console.error("Error fetching categories:", error);
    res
      .status(500)
      .json({ message: "Failed to fetch categories due to a server error." });
  }
};

export const fetchCategories = async (req: Request, res: Response) => {
  try {
    const categories = await CategoryService.getCategoriesWithSubcategories(req.user!.id);
    res.json(categories);
  } catch (error) {
    console.error("Error fetching categories:", error);
    res.status(500).json({ message: "Failed to fetch categories", error });
  }
};

export const getCategoryById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ message: "Category ID is required." });
    }
    const category = await CategoryService.getCategoryById(id, req.user!.id);
    if (!category) {
      return res.status(404).json({ message: "Category not found." });
    }
    res.status(200).json(category);
  } catch (error) {
    console.error("Error fetching category by ID:", error);
    res.status(500)
      .json({ message: "Failed to fetch category due to a server error." });
  }
};

export const getHierarchy = async (req: Request, res: Response) => {
  try {
    const hierarchy = await CategoryService.getCategoryHierarchy(req.user!.id);
    res.status(200).json(hierarchy);
  } catch (error) {
    console.error("Error fetching category hierarchy:", error);
    res.status(500).json({ message: "Failed to fetch category hierarchy." });
  }
};

export const createCategory = async (req: Request, res: Response) => {
  try {
    const { name, parentId } = req.body;
    const userId = req.user!.id;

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

    await validateParentCategory(parentId, userId);

    const category = await CategoryService.createCategory({ name, parentId }, userId);
    res.status(201).json(category);
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error("Error creating category:", error);
    res
      .status(500)
      .json({ message: "Failed to create category due to a server error." });
  }
};

export const getCategoriesByParentId = async (parentId: string, userId: string) => {
  // A parent with zero children is a perfectly valid, common state (e.g. a
  // freshly-created leaf category) — not an error. This used to throw
  // whenever the result set was empty, which the caller's catch turned into
  // a 500 for what should have been a plain `200 []`.
  return Category.findAll({
    where: { parentId, userId },
    include: [
      {
        model: Category,
        as: "subcategories",
        attributes: ["id", "name", "parentId"],
      },
    ],
  });
};

export const updateCategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, parentId } = req.body;
    const userId = req.user!.id;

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

    await validateParentCategory(parentId, userId);
    const updatedCategory = await CategoryService.updateCategory(
      id,
      { name, parentId },
      userId
    );

    if (!updatedCategory) {
      return res.status(404).json({ message: "Category not found." });
    }

    res.status(200).json(updatedCategory);
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error("Error updating category:", error);
    res
      .status(500)
      .json({ message: "Failed to update category due to a server error." });
  }
};

export const deleteCategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    if (!id) {
      return res.status(400).json({ message: "Category ID is required." });
    }

    const category = await CategoryService.getCategoryById(id, userId);
    if (!category) {
      return res.status(404).json({ message: "Category not found." });
    }

    const categoryWithSubcategories = await CategoryService.getCategoryById(
      id,
      userId,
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

    await CategoryService.deleteCategory(id, userId);

    res.status(200).json({ message: "Category deleted successfully." });
  } catch (error) {
    console.error("Error deleting category:", error);
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    res
      .status(500)
      .json({ message: "Failed to delete category due to a server error." });
  }
};
