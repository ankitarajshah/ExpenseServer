// routes/tagRoutes.ts
import express from "express";
import TagController from "../controllers/tagController";

const router = express.Router();

// Define routes for tag operations
router.post("/", TagController.createTag);          // Create a new tag
router.get("/", TagController.getTags);              // Get all tags
router.get("/:id", TagController.getTagById);       // Get a tag by ID
router.put("/:id", TagController.updateTag);         // Update a tag by ID
router.delete("/:id", TagController.deleteTag);      // Delete a tag by ID

export default router;
