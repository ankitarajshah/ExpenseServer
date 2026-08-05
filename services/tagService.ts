import { Tag } from "../models/tag";
import { TagCreationAttributes } from "../models/tag";
import { AppError } from "../utils/AppError";

export const createTag = async (
  tagData: Partial<TagCreationAttributes>
): Promise<Tag> => {
  if (!tagData.title) {
    throw new AppError("Tag title is required.", 400);
  }

  try {
    const tag = await Tag.create(tagData as TagCreationAttributes);

    return tag;
  } catch (error) {
    console.error(
      `Error creating tag: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
    throw new Error(
      `Error creating tag: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
};

export const getAllTags = async (): Promise<Tag[]> => {
  try {
    const tags = await Tag.findAll();

    return tags;
  } catch (error) {
    console.error(
      `Error fetching tags: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
    throw new Error(
      `Error fetching tags: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
};

export const getTagById = async (tagId: string): Promise<Tag | null> => {
  try {
    const tag = await Tag.findOne({ where: { id: tagId } });
    if (tag) {
    } else {
      console.warn(`Tag with ID ${tagId} not found.`);
    }
    return tag;
  } catch (error) {
    console.error(
      `Error fetching tag: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
    throw new Error(
      `Error fetching tag: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
};

export const updateTag = async (
  tagId: string,
  tagData: Partial<TagCreationAttributes>
): Promise<Tag | null> => {
  try {
    const [updated] = await Tag.update(tagData, {
      where: { id: tagId },
    });
    if (updated) {
      const updatedTag = await Tag.findOne({ where: { id: tagId } });

      return updatedTag;
    }
    console.warn(`Tag with ID ${tagId} not found for update.`);
    return null;
  } catch (error) {
    console.error(
      `Error updating tag: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
    throw new Error(
      `Error updating tag: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
};

export const deleteTag = async (tagId: string): Promise<boolean> => {
  try {
    const deleted = await Tag.destroy({
      where: { id: tagId },
    });
    if (deleted > 0) {
      return true;
    }
    console.warn(`Tag with ID ${tagId} not found for deletion.`);
    return false;
  } catch (error) {
    console.error(
      `Error deleting tag: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
    throw new Error(
      `Error deleting tag: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
};
