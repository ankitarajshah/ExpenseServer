import { Transaction } from "../models/transaction";
import { TransactionTag } from "../models/transactiontag";
import { Account } from "../models";
// Define the UpdateTransactionData interface at the top of the file
interface UpdateTransactionData {
  accountId?: string;
  personId?: string;
  categoryId?: string;
  tag?: string | string[];
  status?: boolean;
}

export class TransactionService {
  static async createTransaction(transactionData: {
    title: string;
    date: string;
    amount: number;
    categoryId?: string | null; // Add categoryId
    personId?: string;
    type?: "credit" | "debit";
    tag?: string;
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

    // Validate incoming data here if necessary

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
  //     const transaction = await Transaction.findByPk(transactionId);

  //     if (!transaction) {
  //       console.error(`Transaction with ID ${transactionId} not found`);
  //       throw new Error(`Transaction with ID ${transactionId} not found`);
  //     }

  //     const updatedData: UpdateTransactionData = {
  //       accountId: updateData.accountId ?? transaction.accountId,
  //       personId: updateData.personId ?? transaction.personId,
  //       categoryId: updateData.categoryId ?? transaction.categoryId,
  //     };

  //     const [updatedCount] = await Transaction.update(updatedData, {
  //       where: { id: transactionId },
  //     });
  //     console.log(
  //       `${updatedCount} rows updated for transaction ID ${transactionId}`
  //     );
  //     // Handle personId as a single value (not array)
  //     if (updateData.personId) {
  //       updatedData.personId = updateData.personId; // Ensure personId is a single value
  //     }

  //     // Handle categoryId as a single value (not array)
  //     if (updateData.categoryId) {
  //       updatedData.categoryId = updateData.categoryId; // Ensure categoryId is a single value
  //     }

  //     // Handle tag update (single tag)
  //     if (updateData.tag) {
  //       await TransactionService.upsertTransactionTag(
  //         transactionId,
  //         updateData.tag
  //       );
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
      // const accountIdString = Array.isArray(updateData.accountId)
      //   ? updateData.accountId[0]
      //   : updateData.accountId;
      const accountIdString = updateData.accountId;
      console.log("Resolved Account ID:", accountIdString);
      const account = await Account.findByPk(accountIdString);
      if (!account) {
        throw new Error("Account not found");
      }
      const transaction = await Transaction.findByPk(transactionId);

      if (!transaction) {
        console.error(`Transaction with ID ${transactionId} not found`);
        throw new Error(`Transaction with ID ${transactionId} not found`);
      }

      const updatedData: UpdateTransactionData = {
        accountId: accountIdString ?? transaction.accountId,
        // accountId: updateData.accountId
        //   ? updateData.accountId[0]
        //   : transaction.accountId,
        personId: updateData.personId
          ? updateData.personId[0]
          : transaction.personId,
        categoryId: updateData.categoryId
          ? updateData.categoryId[0]
          : transaction.categoryId,
        status: updateData.status ?? true,
      };
      // console.log("updatedData", updateData, updatedData);
      const [updatedCount] = await Transaction.update(updatedData, {
        where: { id: transactionId },
      });
      console.log(
        `${updatedCount} rows updated for transaction ID ${transactionId}`
      );

      // Handle tag update (upsert tags)
      if (updateData.tag) {
        const tagsArray = Array.isArray(updateData.tag)
          ? updateData.tag
          : [updateData.tag];
        for (const tagId of tagsArray) {
          await TransactionService.upsertTransactionTag(transactionId, tagId);
        }
      }

      console.log("Transaction updated successfully");
      return updatedCount; // Return the number of affected rows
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
    tagId: string
  ): Promise<void> {
    try {
      await TransactionTag.upsert({
        transactionId: transactionId,
        tagId: tagId,
      });
      console.log(`Tag ${tagId} associated with transaction ${transactionId}`);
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
