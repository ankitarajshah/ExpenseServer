import { Transaction } from "../models/transaction";
import { Category } from "../models";
import { TransactionTag } from "../models/transactiontag";
import { Account } from "../models";
import { Tag } from "../models";
import { Person } from "../models";

// Define the UpdateTransactionData interface at the top of the file
interface UpdateTransactionData {
  title: string;
  date: string;
  amount: number | null;
  categoryId: string | null;
  personId: string;
  transactionType: string | null;
  tags: string[];
  accountId: string;
  status: "completed" | "pending" | "later";
}
interface GetTransactionsParams {
  order: [string, "ASC" | "DESC"];
  page: number;
  size: number;
  status?: string;
}
export class TransactionService {
  static async createTransaction(transactionData: {
    title: string;
    date: string;
    amount?: number | null;
    categoryId?: string;
    personId?: string | null;
    transactionType?: string | null;
    tags?: string[];
    accountId?: string;
    status: "completed" | "pending" | "later";
  }) {
    const {
      title,
      amount,
      status,
      date,
      transactionType,
      accountId,
      categoryId,
      personId,
      tags,
    } = transactionData;

    // Convert date to a Date object if it's a string
    const transactionDate = typeof date === "string" ? new Date(date) : date;
    const accountIdString = Array.isArray(accountId) ? accountId[0] : accountId;

    console.log("Creating transaction with accountId:", accountIdString);

    // Create a new transaction and associate it with the account
    const newTransaction = await Transaction.create({
      title,
      amount,
      status,
      date: transactionDate,
      transactionType,
      accountId: accountIdString,
      categoryId,
      personId: personId ?? undefined,
      tags,
    });

    return newTransaction;
  }

  static async getTransactions({
    order = ["date", "DESC"],
    page,
    size,
    status,
  }: GetTransactionsParams) {
    try {
      const filters: any = {};
      if (status) filters.status = status;
      const offset = (page - 1) * size;

      // Find and count transactions based on the status and pagination parameters
      const transcount = await Transaction.findAndCountAll({
        where: filters, // If status is provided, filter by status, else ignore
        limit: size,
        offset,
        order: [order],
      });

      // Return the paginated response
      return {
        transactions: transcount.rows,
        totalItems: transcount.count,
        totalPages: Math.ceil(transcount.count / size),
        currentPage: page,
      };
    } catch (error) {
      console.error("Error fetching transactions:", error);
      throw new Error("Failed to fetch transactions");
    }
  }
  static async getTransactionById(transactionId: string) {
    try {
      // Fetch the transaction by ID with its associated data
      const transaction = await Transaction.findByPk(transactionId, {
        include: [
          { model: Category, as: "category" }, // Include associated category with alias
          { model: Person, as: "person" }, // Include associated person with alias
          { model: Account, as: "account" }, // Include associated account with alias
          {
            model: Tag,
            as: "tags",
            through: { attributes: [] },
          },
        ],
      });

      if (!transaction) {
        console.error(`Transaction with ID ${transactionId} not found`);
        throw new Error(`Transaction with ID ${transactionId} not found`);
      }
      return transaction;
    } catch (error) {
      console.error(
        `Failed to fetch transaction with ID ${transactionId}:`,
        error
      );
      throw new Error("Failed to fetch transaction");
    }
  }

  static async updateTransaction(
    transactionId: string,
    updateData: UpdateTransactionData
  ): Promise<number> {
    try {
      const transaction = await Transaction.findByPk(transactionId);
      if (!transaction) {
        throw new Error(`Transaction with ID ${transactionId} not found`);
      }
      if (updateData.categoryId) {
        const categoryId = updateData.categoryId;
        const category = await Category.findByPk(categoryId);
        if (!category) {
          throw new Error(`Category with ID ${categoryId} not found`);
        }
        console.log("Category ID validated:", categoryId);
        updateData.categoryId = categoryId;
      }
      const personId =
        Array.isArray(updateData.personId) && updateData.personId.length > 0
          ? updateData.personId[0]
          : updateData.personId;

      // Prepare updated data
      const updatedData: any = {
        title: updateData.title ?? transaction.title,
        amount: updateData.amount ?? transaction.amount,
        categoryId: updateData.categoryId ?? transaction.categoryId,
        transactionType:
          updateData.transactionType ?? transaction.transactionType,
        status: updateData.status,
        accountId: updateData.accountId ?? transaction.accountId,
        personId: personId ?? transaction.personId,
        tags: updateData.tags ?? [],
      };
      if (updateData.status === "later") {
        updatedData.status = "later";
      }
      console.log("Final updated data:", updatedData);
      const [updatedCount] = await Transaction.update(updatedData, {
        where: { id: transactionId },
      });

      // Handle tags if provided
      if (updateData.tags) {
        console.log("Processing tags:", updateData.tags);
        const tagData = updateData.tags.map((item: any) => {
          // Check if the tag is new or existing based on its value or id
          const isExistingTag =
            item.value?.includes("-") || item.id?.includes("-");
          return {
            id: isExistingTag ? item.value || item.id : undefined, // Use value or id for existing tags
            name: !isExistingTag ? item.label : undefined, // Use label for new tags
          };
        });
        console.log("Tag data to upsert:", tagData);
        await TransactionService.upsertTransactionTag(transactionId, tagData);
        console.log("Tags upserted for transaction ID", transactionId);
      }

      console.log("Transaction updated successfully");
      return updatedCount;
    } catch (error) {
      console.error(
        `Error updating transaction with ID ${transactionId}: `,
        error
      );
      throw new Error("Failed to update transaction");
    }
  }

  static async upsertTransactionTag(
    transactionId: string,
    tagData: Array<{ id?: string; name?: string }> // Accept an array of objects with either id (for existing tags) or name (for new tags)
  ): Promise<void> {
    try {
      // Separate existing tag IDs and new tags (by name)
      const existingTags = tagData.filter((tag) => tag.id);
      const newTagsData = tagData.filter((tag) => !tag.id); // Tags with names to be created

      // Insert new tags into the `tags` table if they don't already exist
      const newTags = await Promise.all(
        newTagsData.map(async (tag) => {
          try {
            // Create new tag with provided name
            const createdTag = await Tag.create({ title: tag.name ?? "" }); // Ensure 'name' is mapped to 'title' in the model
            return createdTag.id; // Return the ID of the newly created tag
          } catch (error) {
            console.error(`Failed to create new tag ${tag.name}: `, error);
            throw new Error("Failed to create new tag");
          }
        })
      );

      // Combine existing tag IDs with new tag IDs (created in the previous step)
      const allTagIds = [
        ...existingTags.map((tag) => tag.id!).filter((id) => id !== undefined), // Ensure all `id` values are defined
        ...newTags,
      ];

      // Clear existing tags for the transaction
      await TransactionTag.destroy({
        where: { transactionId },
      });

      // Upsert the tags for the transaction, ensuring `tagId` is always a string
      await Promise.all(
        allTagIds.map((tagId) =>
          TransactionTag.upsert({
            transactionId,
            tagId,
          })
        )
      );

      console.log(`Tags updated for transaction ${transactionId}`);
    } catch (error) {
      console.error(`Failed to update transaction tags: `, error);
      throw new Error("Failed to update transaction tags");
    }
  }

  static async deleteTransaction(
    transactionId: string
  ): Promise<{ success: boolean }> {
    try {
      const transaction = await Transaction.findByPk(transactionId);

      if (!transaction) {
        console.error(`Transaction with ID ${transactionId} not found`);
        return { success: false };
      }

      const deletedCount = await Transaction.destroy({
        where: { id: transactionId },
      });
      return { success: deletedCount > 0 };
    } catch (error) {
      console.error(
        `Failed to delete transaction with ID ${transactionId}: `,
        error
      );
      return { success: false };
    }
  }
}
