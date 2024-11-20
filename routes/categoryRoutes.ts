import { Router } from "express";

const router = Router();

import { CategoryController } from "../controllers/categoryController";

// Define routes for Category
router.get("/", CategoryController.getAllCategories); 
router.get("/:id", CategoryController.getCategoryById); 
router.post("/", CategoryController.createCategory);
router.put("/:id", CategoryController.updateCategory); 
router.delete("/:id", CategoryController.deleteCategory); 

export default router;
