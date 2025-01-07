import { Tag } from "../models/tag";
import { TagCreationAttributes } from "../models/tag";

class TagService {
  static async createTag(
    tagData: Partial<TagCreationAttributes>
  ): Promise<Tag> {
    if (!tagData.title) {
      console.error("Tag title is required.");
      throw new Error("Tag title is required.");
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
  }

  static async getAllTags(): Promise<Tag[]> {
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
  }

  static async getTagById(tagId: string): Promise<Tag | null> {
    try {
      const tag = await Tag.findOne({ where: { id: tagId } });
      if (tag) {
        console.log(`Fetched tag: ${tag.id}`);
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
  }


  static async updateTag(
    tagId: string,
    tagData: Partial<TagCreationAttributes>
  ): Promise<Tag | null> {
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
  }

  static async deleteTag(tagId: string): Promise<boolean> {
    try {
      const deleted = await Tag.destroy({
        where: { id: tagId },
      });
      if (deleted > 0) {
        console.log(`Tag deleted successfully: ${tagId}`);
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
  }
}

export default TagService;
