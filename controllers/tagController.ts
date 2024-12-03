// controllers/tagController.ts
import { Request, Response } from "express";
import TagService from "../services/tagService";
import { body, validationResult } from 'express-validator';
class TagController {
  // Create a new tag
  static async createTag(req: Request, res: Response) {
    await body('name').notEmpty().withMessage('Tag name is required').run(req);
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    try {
      const tagData = req.body;
      const tag = await TagService.createTag(tagData);
      res.status(201).json(tag);
    } catch (error) {
      res.status(500).json({ message: (error as Error).message });
    }
  }

  // Get all tags
  static async getTags(req: Request, res: Response) {
    try {
      const tags = await TagService.getAllTags();
      res.status(200).json(tags);
    } catch (error) {
      res.status(500).json({ message: (error as Error).message });
    }
  }

  // Get tag by ID
  static async getTagById(req: Request, res: Response) {
    try {
      const tagId = req.params.id;
      const tag = await TagService.getTagById(tagId);
      if (!tag) {
        return res.status(404).json({ message: "Tag not found" });
      }
      res.status(200).json(tag);
    } catch (error) {
      res.status(500).json({ message: (error as Error).message });
    }
  }

  // Update a tag by ID
  static async updateTag(req: Request, res: Response) {
    try {
      const tagId = req.params.id;
      const tagData = req.body;
      const updatedTag = await TagService.updateTag(tagId, tagData);
      if (!updatedTag) {
        return res.status(404).json({ message: "Tag not found" });
      }
      res.status(200).json(updatedTag);
    } catch (error) {
      res.status(500).json({ message: (error as Error).message });
    }
  }

  // Delete a tag by ID
  static async deleteTag(req: Request, res: Response) {
    try {
      const tagId = req.params.id;
      const deletedTag = await TagService.deleteTag(tagId);
      if (!deletedTag) {
        return res.status(404).json({ message: "Tag not found" });
      }
      res.status(204).send(); // No content for successful delete
    } catch (error) {
      res.status(500).json({ message: (error as Error).message });
    }
  }
}

export default TagController;
