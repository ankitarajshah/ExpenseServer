import { Request, Response } from "express";
import { TransactionService } from "../services/transactionService";

// Define interfaces for request body types
interface CreateTransactionData {
  title: string;
  date: string;
  amount: number;
  categoryId?: string | null; // Add categoryId
  personId?: string;
  type?: "credit" | "debit";
  tag?: string;
  accountId: string;
  status: boolean;
}

interface UpdateTransactionData {
  personId?: string;
  categoryId?: string;
  tag?: string;
  status?: boolean;
}

export class TransactionController {
  // Create a new transaction
  static async createTransaction(req: Request, res: Response) {
    const {
      title,
      amount,
      status = false,
      date,
      type,
      accountId,
      categoryId,
      personId,
      tag,
    }: CreateTransactionData = req.body;

    console.log("Incoming transaction data:", req.body);

    try {
      // Validate compulsory fields
      if (!title || !date || !amount || !type) {
        return res.status(400).json({
          success: false,
          message: "Title, date, amount, and type are required",
        });
      }
      // Validate date
      if (isNaN(new Date(date).getTime())) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid date format" });
      }
      // Validate incoming data here if necessary
      // const accountId = account;
      const account = accountId
        ? Array.isArray(accountId)
          ? accountId.filter((id) => id !== undefined)
          : [accountId]
        : [];
      console.log(account, "acccccIDaaaaa");

      const transactionCategoryId = categoryId || null; // Default to null if not provided
      // const transactionPersonId = personId || null; // Default to null if not provided
      // const transactionTag = tag || null; // Default to null if not provided

      const transaction = await TransactionService.createTransaction({
        title,
        amount,
        status: false,
        date,
        type,
        categoryId: transactionCategoryId,
        personId,
        tag,
        accountId,
      });
      return res.status(201).json({ success: true, transaction });
    } catch (error) {
      console.error("Error creating transaction:", error);
      return res
        .status(500)
        .json({ success: false, message: "Error creating transaction" });
    }
  }

  // Get all transactions
  static async getTransactions(req: Request, res: Response) {
    try {
      const transactions = await TransactionService.getTransactions();
      return res.status(200).json({ success: true, transactions });
    } catch (error) {
      console.error("Error retrieving transactions:", error);
      return res
        .status(500)
        .json({ success: false, message: "Error retrieving transactions" });
    }
  }

  // Get a transaction by ID
  static async getTransactionById(req: Request, res: Response) {
    const transactionId = req.params.id;
    console.log(`Fetching transaction with ID: ${transactionId}`);
    try {
      const transaction = await TransactionService.getTransactionById(
        transactionId
      );
      if (!transaction) {
        return res
          .status(404)
          .json({ success: false, message: "Transaction not found" });
      }
      return res.status(200).json({ success: true, transaction });
    } catch (error) {
      console.error("Error retrieving transaction:", error);
      return res
        .status(500)
        .json({ success: false, message: "Error retrieving transaction" });
    }
  }

  // Update a transaction by ID
  // static async updateTransaction(req: Request, res: Response) {
  //   const transactionId = req.params.id;
  //   const { personId, categoryId, tag }: UpdateTransactionData = req.body;

  //   try {
  //     const existingTransaction = await TransactionService.getTransactionById(
  //       transactionId
  //     );
  //     if (!existingTransaction) {
  //       return res
  //         .status(404)
  //         .json({ success: false, message: "Transaction not found" });
  //     }

  //     const updatedTransactionData = {
  //       accountId: existingTransaction.accountId,
  //       personId: personId ?? existingTransaction.personId,
  //       categoryId: categoryId ?? existingTransaction.categoryId,
  //     };

  //     const updateResult = await TransactionService.updateTransaction(
  //       transactionId,
  //       updatedTransactionData
  //     );
  //     if (updateResult === 0) {
  //       return res
  //         .status(400)
  //         .json({ success: false, message: "Failed to update transaction" });
  //     }

  //     if (tag) {
  //       await TransactionService.upsertTransactionTag(transactionId, tag);
  //     }

  //     const updatedTransaction = await TransactionService.getTransactionById(
  //       transactionId
  //     );
  //     return res
  //       .status(200)
  //       .json({ success: true, transaction: updatedTransaction });
  //   } catch (error) {
  //     console.error("Error updating transaction:", error);
  //     return res
  //       .status(500)
  //       .json({ success: false, message: "Internal server error" });
  //   }
  // }
  static async updateTransaction(req: Request, res: Response) {
    const transactionId = req.params.id;
    const { personId, categoryId, tag, status }: UpdateTransactionData =
      req.body;

    try {
      // Find the existing transaction by ID
      const existingTransaction = await TransactionService.getTransactionById(
        transactionId
      );
      if (!existingTransaction) {
        return res
          .status(404)
          .json({ success: false, message: "Transaction not found" });
      }
console.log("existingTransaction",existingTransaction);
      // Prepare the updated transaction data
      const updatedTransactionData: any = {
        accountId: existingTransaction.accountId, // Retain the existing account ID
        status: true,
      };

      // Update personId if provided
      if (personId) {
        updatedTransactionData.personId = Array.isArray(personId)
          ? personId
          : [personId];
      }

      // Update categoryId if provided
      if (categoryId) {
        updatedTransactionData.categoryId = Array.isArray(categoryId)
          ? categoryId
          : [categoryId];
      }

      // Update the transaction with the new data
      const updateResult = await TransactionService.updateTransaction(
        transactionId,
        updatedTransactionData
      );
      if (updateResult === 0) {
        return res
          .status(400)
          .json({ success: false, message: "Failed to update transaction" });
      }

      // Handle the tag update (upsert)
      if (tag) {
        // If it's an array of tags, handle multiple tags
        const tagsArray = Array.isArray(tag) ? tag : [tag];
        for (const tagId of tagsArray) {
          await TransactionService.upsertTransactionTag(transactionId, tagId);
        }
      }

      // Fetch the updated transaction
      const updatedTransaction = await TransactionService.getTransactionById(
        transactionId
      );

      // Return the updated transaction in the response
      return res
        .status(200)
        .json({ success: true, transaction: updatedTransaction });
    } catch (error) {
      console.error("Error updating transaction:", error);
      return res
        .status(500)
        .json({ success: false, message: "Internal server error" });
    }
  }

  // Delete a transaction by ID
  static async deleteTransaction(req: Request, res: Response) {
    const transactionId = req.params.id;
    try {
      const { success } = await TransactionService.deleteTransaction(
        transactionId
      );
      if (!success) {
        return res
          .status(404)
          .json({ success: false, message: "Transaction not found" });
      }
      return res
        .status(200)
        .json({ success: true, message: "Transaction deleted successfully" });
    } catch (error) {
      console.error("Error deleting transaction:", error);
      return res
        .status(500)
        .json({ success: false, message: "Error deleting transaction" });
    }
  }
}
