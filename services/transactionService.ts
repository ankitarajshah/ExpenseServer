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
  amount: number;
  categoryId?: string | null;
  personId?: string;
  type?: "credit" | "debit";
  tag?: string[];
  accountId: string;
  status?: boolean;
}

export class TransactionService {
  static async createTransaction(transactionData: {
    title: string;
    date: string;
    amount: number;
    categoryId?: string; // Add categoryId
    personId?: string;
    type?: "credit" | "debit";
    tag?: string[];
    accountId: string;
    status: boolean;
  }) {
    const {
      title,
      amount,
      status,
      date,
      type = "credit",
      accountId,
      categoryId,
      personId,
      tag,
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
      type,
      accountId: accountIdString,
    });

    return newTransaction;
  }

  static async getTransactions() {
    try {
      return await Transaction.findAll();
    } catch (error) {
      console.error("Failed to fetch transactions:", error);
      throw new Error("Failed to fetch transactions");
    }
  }

  static async getTransactionById(transactionId: string) {
    try {
      const transaction = await Transaction.findByPk(transactionId);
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
  // static async updateTransaction(
  //   transactionId: string,
  //   updateData: UpdateTransactionData
  // ): Promise<number> {
  //   try {
  //     console.log("Account ID being passed:", updateData.accountId);
  //     const accountIdString = updateData.accountId;
  //     console.log("Resolved Account ID:", accountIdString);
  //     const account = await Account.findByPk(accountIdString);
  //     if (!account) {
  //       throw new Error("Account not found");
  //     }
  //     const transaction = await Transaction.findByPk(transactionId);

  //     if (!transaction) {
  //       console.error(`Transaction with ID ${transactionId} not found`);
  //       throw new Error(`Transaction with ID ${transactionId} not found`);
  //     }

  //     const updatedData: UpdateTransactionData = {
  //       accountId: accountIdString ?? transaction.accountId,
  //       personId: Array.isArray(updateData.personId)
  //         ? updateData.personId[0]
  //         : updateData.personId,
  //       categoryId: Array.isArray(updateData.categoryId)
  //         ? updateData.categoryId[0]
  //         : updateData.categoryId ?? transaction.categoryId,
  //       status: updateData.status ?? true,
  //     };

  //     const [updatedCount] = await Transaction.update(
  //       updatedData,
  //       {
  //         where: { id: transactionId },
  //       }
  //     );
  //     console.log(
  //       `${updatedCount} rows updated for transaction ID ${transactionId}`
  //     );

  //     // Handle tag update (upsert tags)
  //     if (updateData.tag) {
  //       const tagsArray = Array.isArray(updateData.tag)
  //         ? updateData.tag
  //         : [updateData.tag];
  //       // Clear existing tags for the transaction before adding the new ones
  //       await TransactionTag.destroy({
  //         where: { transactionId },
  //       });

  //       // Insert each tag individually
  //       for (const tagId of tagsArray) {
  //         await TransactionService.upsertTransactionTag(
  //           transactionId,
  //           tagsArray
  //         );
  //       }
  //     }

  //     console.log("Transaction updated successfully");
  //     return updatedCount; // Return the number of affected rows
  //   } catch (error) {
  //     console.error(
  //       `Error updating transaction with ID ${transactionId}: `,
  //       error
  //     );
  //     throw new Error("Failed to update transaction");
  //   }
  // }
  static async updateTransaction(
    transactionId: string,
    updateData: UpdateTransactionData
  ): Promise<number> {
    try {
      console.log("Account ID being passed:", updateData.accountId);

      // Ensure the provided account exists
      const account = await Account.findByPk(updateData.accountId);
      if (!account) {
        throw new Error("Account not found");
      }
      console.log("Account found:", account);
      // Retrieve the transaction to update
      const transaction = await Transaction.findByPk(transactionId);
      if (!transaction) {
        throw new Error(`Transaction with ID ${transactionId} not found`);
      }
      console.log("Transaction retrieved:", transaction);
      // Ensure categoryId is a valid UUID and exists
      if (updateData.categoryId) {
        const categoryId = updateData.categoryId;

        const category = await Category.findByPk(categoryId);
        if (!category) {
          throw new Error(`Category with ID ${categoryId} not found`);
        }
        console.log("Category ID validated:", categoryId);
        updateData.categoryId = categoryId;
      }

      // Ensure personId is consistent
      const personId =
        Array.isArray(updateData.personId) && updateData.personId.length > 0
          ? updateData.personId[0]
          : updateData.personId;

      // Prepare updated data
      const updatedData: any = {
        title: updateData.title ?? transaction.title,
        amount: updateData.amount ?? transaction.amount,
        categoryId: updateData.categoryId ?? transaction.categoryId,
        type: updateData.type ?? transaction.type,
        status: updateData.status ?? transaction.status,
        accountId: updateData.accountId ?? transaction.accountId,
        personId: personId ?? transaction.personId, // Ensure personId is correctly assigned
      };

      console.log("Final updated data:", updatedData);

      // Update the transaction
      const [updatedCount] = await Transaction.update(updatedData, {
        where: { id: transactionId },
      });

      console.log(
        `${updatedCount} rows updated for transaction ID ${transactionId}`
      );

      // Handle tags if provided
      if (updateData.tag) {
        const tagData = updateData.tag.map((item) => {
          if (item.includes("-")) {
            // This is a UUID (existing tag ID)
            return { id: item };
          } else {
            // This is a new tag name
            return { name: item };
          }
        });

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
