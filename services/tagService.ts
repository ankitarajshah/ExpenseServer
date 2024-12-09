import { Tag } from "../models/tag"; 
import { TagCreationAttributes } from "../models/tag";

class TagService {
  // Create a new tag
  static async createTag(tagData: Partial<TagCreationAttributes>): Promise<Tag> {
    if (!tagData.title) {
      console.error("Tag title is required.");
      throw new Error("Tag title is required.");
    }

    try {
      const tag = await Tag.create(tagData as TagCreationAttributes);
      // console.log(`Tag created successfully: ${tag.id}`); // Log the created tag ID
      return tag;
    } catch (error) {
      console.error(`Error creating tag: ${error instanceof Error ? error.message : "Unknown error"}`);
      throw new Error(
        `Error creating tag: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  // Get all tags
  static async getAllTags(): Promise<Tag[]> {
    try {
      const tags = await Tag.findAll();
      // console.log(`Fetched ${tags.length} tags.`); // Log the number of tags fetched
      return tags;
    } catch (error) {
      console.error(`Error fetching tags: ${error instanceof Error ? error.message : "Unknown error"}`);
      throw new Error(
        `Error fetching tags: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  // Get tag by ID
  static async getTagById(tagId: string): Promise<Tag | null> {
    try {
      const tag = await Tag.findOne({ where: { id: tagId } });
      if (tag) {
        console.log(`Fetched tag: ${tag.id}`); // Log the fetched tag ID
      } else {
        console.warn(`Tag with ID ${tagId} not found.`); // Log a warning if tag not found
      }
      return tag;
    } catch (error) {
      console.error(`Error fetching tag: ${error instanceof Error ? error.message : "Unknown error"}`);
      throw new Error(
        `Error fetching tag: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  // Update a tag by ID
  static async updateTag(tagId: string, tagData: Partial<TagCreationAttributes>): Promise<Tag | null> {
    try {
      const [updated] = await Tag.update(tagData, {
        where: { id: tagId },
      });
      if (updated) {
        const updatedTag = await Tag.findOne({ where: { id: tagId } });
        // console.log(`Tag updated successfully: ${tagId}`); // Log the updated tag ID
        return updatedTag;
      }
      console.warn(`Tag with ID ${tagId} not found for update.`); // Log a warning if tag not found
      return null; // Tag not found
    } catch (error) {
      console.error(`Error updating tag: ${error instanceof Error ? error.message : "Unknown error"}`);
      throw new Error(
        `Error updating tag: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  // Delete a tag by ID
  static async deleteTag(tagId: string): Promise<boolean> {
    try {
      const deleted = await Tag.destroy({
        where: { id: tagId },
      });
      if (deleted > 0) {
        console.log(`Tag deleted successfully: ${tagId}`); // Log the deleted tag ID
        return true; // Tag was deleted
      }
      console.warn(`Tag with ID ${tagId} not found for deletion.`); // Log a warning if tag not found
      return false; // Tag not found
    } catch (error) {
      console.error(`Error deleting tag: ${error instanceof Error ? error.message : "Unknown error"}`);
      throw new Error(
        `Error deleting tag: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }
}

export default TagService;
