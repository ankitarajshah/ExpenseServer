import { Request, Response } from "express";
import * as TagService from "../services/tagService";
import { AppError } from "../utils/AppError";

export const createTag = async (req: Request, res: Response) => {
  try {
    const tagData = req.body;
    const tag = await TagService.createTag(tagData, req.user!.id);
    res.status(201).json(tag);
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getTags = async (req: Request, res: Response) => {
  try {
    const tags = await TagService.getAllTags(req.user!.id);
    res.status(200).json(tags);
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    res.status(500).json({ message: (error as Error).message });
  }
};

export const getTagById = async (req: Request, res: Response) => {
  try {
    const tagId = req.params.id;
    const tag = await TagService.getTagById(tagId, req.user!.id);
    if (!tag) {
      return res.status(404).json({ message: "Tag not found" });
    }
    res.status(200).json(tag);
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    res.status(500).json({ message: (error as Error).message });
  }
};

export const updateTag = async (req: Request, res: Response) => {
  try {
    const tagId = req.params.id;
    const tagData = req.body;
    const updatedTag = await TagService.updateTag(tagId, tagData, req.user!.id);
    if (!updatedTag) {
      return res.status(404).json({ message: "Tag not found" });
    }
    res.status(200).json(updatedTag);
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    res.status(500).json({ message: (error as Error).message });
  }
};

export const deleteTag = async (req: Request, res: Response) => {
  try {
    const tagId = req.params.id;
    const deletedTag = await TagService.deleteTag(tagId, req.user!.id);
    if (!deletedTag) {
      return res.status(404).json({ message: "Tag not found" });
    }
    res.status(204).send();
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    res.status(500).json({ message: (error as Error).message });
  }
};
