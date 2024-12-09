import { Request, Response } from "express";
import { TransactionService } from "../services/transactionService";
import { CategoryService } from "../services/categoryService";
import { PersonService } from "../services/personService";

// Define interfaces for request body types
interface CreateTransactionData {
  title: string;
  date: string;
  amount: number;
  categoryId?: string | null; // Add categoryId
  personId?: string;
  type?: "credit" | "debit";
  tags?: string[];
  accountId: string;
  status: boolean;
}

interface UpdateTransactionData {
  title: string;
  date: string;
  amount: number;
  categoryId?: string | null; // Add categoryId
  personId?: string;
  type?: "credit" | "debit";
  tags?: string[];
  accountId: string;
  status: boolean;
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
      tags,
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
      // console.log(account, "acccccIDaaaaa");
      const tagsArray = Array.isArray(tags) ? tags : tags ? [tags] : [];
      const transactionCategoryId = Array.isArray(categoryId)
        ? categoryId.filter((id) => id !== undefined && id !== null) // Filter out both undefined and null
        : categoryId
        ? [categoryId]
        : [];

      const transaction = await TransactionService.createTransaction({
        title,
        amount,
        status: false,
        date,
        type,
        categoryId:
          transactionCategoryId.length > 0
            ? transactionCategoryId[0]
            : undefined, // Ensure categoryId is either string or undefined
        personId,
        tag: tagsArray,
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
  // static async updateTransaction(req: Request, res: Response) {
  //   const transactionId = req.params.id;
  //   const { personId, categoryId, tag, status }: UpdateTransactionData =
  //     req.body;

  //   try {
  //     // Find the existing transaction by ID
  //     const existingTransaction = await TransactionService.getTransactionById(
  //       transactionId
  //     );
  //     if (!existingTransaction) {
  //       return res
  //         .status(404)
  //         .json({ success: false, message: "Transaction not found" });
  //     }
  //     console.log("existingTransaction", existingTransaction);

  //     // Prepare the updated transaction data
  //     const updatedTransactionData: any = {
  //       accountId: existingTransaction.accountId, // Retain the existing account ID
  //       status: status ?? existingTransaction.status, // Update status if provided, otherwise keep existing
  //     };

  //     // Validate and update personId if provided
  //     if (personId) {
  //       const personExists = await PersonService.getPersonById(personId); // Ensure the person exists
  //       if (!personExists) {
  //         return res
  //           .status(400)
  //           .json({ success: false, message: "Invalid person ID" });
  //       }
  //       updatedTransactionData.personId = personId;
  //     }

  //     // Validate and update categoryId if provided
  //     if (categoryId) {
  //       // Check if all category IDs exist
  //       const categoryIds = Array.isArray(categoryId)
  //         ? categoryId
  //         : categoryId.split("-"); // Split the serialized categoryId string into an array
  //       const categoriesExist = await Promise.all(
  //         categoryIds.map((id) => CategoryService.getCategoryById(id))
  //       );

  //       // if (categoriesExist.includes(null)) {
  //       //   return res
  //       //     .status(400)
  //       //     .json({ success: false, message: "Some category IDs do not exist" });
  //       // }

  //       updatedTransactionData.categoryId = categoryIds;
  //     }

  //     // Update the transaction with the new data
  //     const updateResult = await TransactionService.updateTransaction(
  //       transactionId,
  //       updatedTransactionData
  //     );
  //     if (updateResult === 0) {
  //       return res
  //         .status(400)
  //         .json({ success: false, message: "Failed to update transaction" });
  //     }

  //     // Handle the tag update (upsert)
  //     if (tag) {
  //       const tagsArray = Array.isArray(tag) ? tag : [tag]; // Ensure tag is an array
  //       await TransactionService.upsertTransactionTag(transactionId, tagsArray);
  //     }

  //     // Fetch the updated transaction
  //     const updatedTransaction = await TransactionService.getTransactionById(
  //       transactionId
  //     );

  //     // Return the updated transaction in the response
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
    const {
      title,
      amount,
      categoryId,
      date,
      type,
      tags,
      accountId,
      personId,
    }: UpdateTransactionData = req.body;

    try {
      console.log(`Searching for transaction ID: ${transactionId}`);
      // Fetch the existing transaction
      const existingTransaction = await TransactionService.getTransactionById(
        transactionId
      );
      if (!existingTransaction) {
        console.log(`Transaction with ID ${transactionId} not found`);
        return res
          .status(404)
          .json({ success: false, message: "Transaction not found" });
      }
      console.log("Existing transaction:", existingTransaction);

      // Prepare the updated transaction data
      const updatedTransactionData: any = {
        title: title ?? existingTransaction.title, // Update title if provided
        amount: amount, // Ensure amount is a number
        date: new Date(date), // Convert date to JavaScript Date object
        type: type ?? existingTransaction.type, // Update type if provided
        status: existingTransaction.status, // Retain the existing status
        accountId: accountId ?? existingTransaction.accountId, // Retain the existing account ID
      };

      // Validate and update personId if provided
      if (personId) {
        console.log(`Validating person ID: ${personId}`);
        const personExists = await PersonService.getPersonById(personId);
        if (!personExists) {
          console.log(`Invalid person ID: ${personId}`);
          return res
            .status(400)
            .json({ success: false, message: "Invalid person ID" });
        }
        updatedTransactionData.personId = personId;
      }

      // Validate and update categoryId if provided
      if (categoryId) {
        console.log(`Validating category IDs: ${categoryId}`);
        const categoryIds = Array.isArray(categoryId)
          ? categoryId
          : categoryId.split("-"); // Split the serialized categoryId string into an array
        const categoriesExist = await Promise.all(
          categoryIds.map((id) => CategoryService.getCategoryById(id))
        );

        // if (categoriesExist.includes(null)) {
        //   console.log(`Some category IDs do not exist: ${categoryIds}`);
        //   return res.status(400).json({ success: false, message: "Some category IDs do not exist" });
        // }

        updatedTransactionData.categoryId = categoryIds;
      }

      // Update the transaction with the new data
      console.log("Updating transaction with data:", updatedTransactionData);
      const updateResult = await TransactionService.updateTransaction(
        transactionId,
        updatedTransactionData
      );
      if (updateResult === 0) {
        console.log(`Failed to update transaction ID ${transactionId}`);
        return res
          .status(400)
          .json({ success: false, message: "Failed to update transaction" });
      }

      console.log(
        `${updateResult} rows updated for transaction ID ${transactionId}`
      );

      // Handle the tag update (upsert)
      if (tags) {
        console.log(`Upserting tags for transaction ID ${transactionId}`);
        const tagData = tags.map((item) => {
          if (item.includes("-")) {
            // This is a UUID (existing tag ID)
            return { id: item };
          } else {
            // This is a new tag name
            return { name: item };
          }
        });

        await TransactionService.upsertTransactionTag(transactionId, tagData);
        console.log("Tags upserted successfully");
      }

      // Fetch the updated transaction
      const updatedTransaction = await TransactionService.getTransactionById(
        transactionId
      );
      console.log("Updated transaction:", updatedTransaction);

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
