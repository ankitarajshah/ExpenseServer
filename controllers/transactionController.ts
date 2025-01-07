import { Request, Response } from "express";
import { TransactionService } from "../services/transactionService";
import { CategoryService } from "../services/categoryService";
import { PersonService } from "../services/personService";
import { Transaction } from "../models";
interface CreateTransactionData {
  title: string;
  date: string;
  amount?: number | null;
  categoryId?: string | null;
  personId?: string | null;
  transactionType?: string | null;
  tags?: string[];
  accountId?: string;
  status: "completed" | "pending" | "later";
}

interface UpdateTransactionData {
  title: string;
  date: string;
  amount: number | null;
  categoryId: string | null;
  personId: string | null;
  transactionType: string | null;
  tags: any;
  accountId: string;
  status: "completed" | "pending" | "later";
}

export class TransactionController {
  // Create a new transaction
  static async createTransaction(req: Request, res: Response) {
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
    }: CreateTransactionData = req.body;

    console.log("Incoming transaction data:", req.body);

    try {
      if (!title || !date) {
        return res.status(400).json({
          success: false,
          message: "Title, date are required",
        });
      }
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
        status: "pending",
        date,
        transactionType,
        categoryId:
          transactionCategoryId.length > 0
            ? transactionCategoryId[0]
            : undefined, // Ensure categoryId is either string or undefined
        personId,
        tags: tagsArray,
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

  static async getTransactions(req: Request, res: Response) {
    try {
      // Extract query parameters from the request
      const order = (req.query.order as [string, "ASC" | "DESC"]) || [
        "date",
        "DESC",
      ];
      const pageAsNumber = Number.parseInt(req.query.page as string);
      const sizeAsNumber = Number.parseInt(req.query.size as string);
      const status = req.query.status as string | undefined;

      // Set default pagination values if not provided
      const page =
        !Number.isNaN(pageAsNumber) && pageAsNumber > 0 ? pageAsNumber : 1;
      const size =
        !Number.isNaN(sizeAsNumber) && sizeAsNumber > 0 ? sizeAsNumber : 3;

      // Call the service to get the transactions
      const { transactions, totalItems, currentPage } =
        await TransactionService.getTransactions({
          order,
          page,
          size,
          status,
        });
   // Calculate total pages
   const totalPages = Math.ceil(totalItems / size);

      // Return the response with transaction data and pagination information
      return res.status(200).json({
        success: true,
        transactions,
        totalItems,
        totalPages,
        currentPage: page,
      });
    } catch (error) {
      console.error("Error retrieving transactions:", error);
      return res
        .status(500)
        .json({ success: false, message: "Error retrieving transactions" });
    }
  }

  static async getTransactionById(req: Request, res: Response) {
    const transactionId = req.params.id;
    //  console.log(`Fetching transaction with ID: ${transactionId}`);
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

  static async updateTransaction(req: Request, res: Response) {
    const transactionId = req.params.id;
    const {
      title,
      amount,
      categoryId,
      date,
      transactionType,
      tags,
      accountId,
      personId,
      status,
    }: UpdateTransactionData = req.body;

    try {
      //  console.log(`Searching for transaction ID: ${transactionId}`);
      const existingTransaction = await TransactionService.getTransactionById(
        transactionId
      );
      if (!existingTransaction) {
        // console.log(`Transaction with ID ${transactionId} not found`);
        return res
          .status(404)
          .json({ success: false, message: "Transaction not found" });
      }
      // console.log("Existing transaction:", existingTransaction);

      // Prepare the updated transaction data
      const updatedTransactionData: any = {
        title: title ?? existingTransaction.title,
        amount: amount ?? existingTransaction.amount,
        date: new Date(date) ?? existingTransaction.date,
        transactionType: transactionType ?? existingTransaction.transactionType,
        status: status ?? existingTransaction.status,
        accountId: accountId ?? existingTransaction.accountId,
        tags,
      };
      if (status === "later") {
        updatedTransactionData.status = "later";
      }
      if (personId) {
        // console.log(`Validating person ID: ${personId}`);
        const personExists = await PersonService.getPersonById(personId);
        if (!personExists) {
          console.log(`Invalid person ID: ${personId}`);
          return res
            .status(400)
            .json({ success: false, message: "Invalid person ID" });
        }
        updatedTransactionData.personId = personId;
      }

      if (categoryId) {
        // console.log(`Validating category ID: ${categoryId}`);
        const categoryExists = await CategoryService.getCategoryById(
          categoryId
        );
        if (!categoryExists) {
          console.log(`Category with ID ${categoryId} not found`);
          return res
            .status(400)
            .json({ success: false, message: "Category not found" });
        }
        updatedTransactionData.categoryId = categoryId;
      }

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
      function processTags(
        tags: { label: string; value: string; id?: string }[]
      ) {
        return tags.map((tag) => {
          console.log(tags, "tagstags");
          if (tag.value) {
            // This tag already exists (existing tag ID)
            return { id: tag.value };
          } else {
            // This is a new tag (new tag name)
            return { title: tag.label };
          }
        });
      }

      if (tags) {
        console.log(`Upserting tags for transaction ID ${transactionId}`);
        const tagData = processTags(tags);
        console.log(tagData, "tagDAtatagDAta");
        try {
          await TransactionService.upsertTransactionTag(transactionId, tagData);
          console.log("Tags upserted successfully");
        } catch (error) {
          console.error("Error updating transaction:", error);
          return res
            .status(500)
            .json({ success: false, message: "Failed to update tags" });
        }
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

  static async bulkInsertTransactions(req: Request, res: Response) {
    try {
      const { transactions } = req.body;
      
      if (!Array.isArray(transactions) || transactions.length === 0) {
        return res.status(400).json({ message: "No transactions provided" });
      }

      const validTransactions = transactions.map((transaction: any) => {
        // Skip invalid entries without title or date
        if (!transaction.title || !transaction.date) {
          return null;
        }

        // Handle null amount case by setting it to 0 if null
        const amount = transaction.amount !== null ? transaction.amount : 0;

        return {
          ...transaction,
          amount, // Ensure amount is not null
        };
      }).filter((transaction) => transaction !== null);

      if (validTransactions.length === 0) {
        return res.status(400).json({ message: "No valid transactions found." });
      }

      const createdTransactions = await Transaction.bulkCreate(validTransactions);
      return res.status(201).json({
        message: "Transactions inserted successfully",
        data: createdTransactions,
      });
    } catch (error) {
      console.error("Bulk insert error:", error);
      return res.status(500).json({
        message: "Failed to insert transactions.",
      });
    }
  }
}
