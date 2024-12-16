import { Router } from "express";

const router = Router();

import { CategoryController } from "../controllers/categoryController";

// Define routes for Category
router.get("/hierarchy", CategoryController.getHierarchy);
// router.get("/", CategoryController.fetchCategories);
router.get("/", CategoryController.getAllCategories);
router.get("/fetch", CategoryController.fetchCategories);
router.get("/:id", CategoryController.getCategoryById);
router.post("/", CategoryController.createCategory);
router.put("/:id", CategoryController.updateCategory);
router.delete("/:id", CategoryController.deleteCategory);
// Route to fetch categories by parent ID
router.get("/categories/parent/:parentId", async (req, res) => {
  try {
    const parentId = req.params.parentId;
    const categories = await CategoryController.getCategoriesByParentId(
      parentId
    );
    res.json(categories);
  } catch (error) {
    console.error("Error fetching categories by parent ID:", error);
    res
      .status(500)
      .json({ message: "Failed to fetch categories by parent ID." });
  }
});

export default router;
