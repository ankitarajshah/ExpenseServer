import { Router } from "express";

const router = Router();

import * as CategoryController from "../controllers/categoryController";
import { authenticate } from "../middlewares/authenticate";

router.use(authenticate);

router.get("/hierarchy", CategoryController.getHierarchy);

router.get("/", CategoryController.getAllCategories);
router.get("/fetch", CategoryController.fetchCategories);

router.get("/parent/:parentId", async (req, res) => {
  try {
    const parentId = req.params.parentId;
    const categories = await CategoryController.getCategoriesByParentId(
      parentId,
      req.user!.id
    );
    res.json(categories);
  } catch (error) {
    console.error("Error fetching categories by parent ID:", error);
    res
      .status(500)
      .json({ message: "Failed to fetch categories by parent ID." });
  }
});

router.get("/:id", CategoryController.getCategoryById);
router.post("/", CategoryController.createCategory);
router.put("/:id", CategoryController.updateCategory);
router.delete("/:id", CategoryController.deleteCategory);

export default router;
