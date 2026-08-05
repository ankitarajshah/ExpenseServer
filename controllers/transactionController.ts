import { Request, Response } from "express";
import * as TransactionService from "../services/transactionService";
import * as CategoryService from "../services/categoryService";
import * as PersonService from "../services/personService";
import { Category, Transaction } from "../models";
import { Op, Sequelize, ValidationError, ForeignKeyConstraintError } from "sequelize";

const ALLOWED_STATUSES = ["completed", "pending", "later"];

// Sequelize throws these for malformed input the route hasn't already
// caught by hand (an invalid ENUM value slipping past validation, a
// non-existent accountId reaching the FK constraint, etc.) — they're client
// mistakes, not server failures, so they should surface as 400s rather than
// falling through to the generic 500 in each catch block below.
const isClientInputError = (error: unknown): boolean =>
  error instanceof ValidationError || error instanceof ForeignKeyConstraintError;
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
interface Filter {
  field: string;
  operator: string;
  value: string | number;
}

export const createTransaction = async (req: Request, res: Response) => {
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

    if (status && !ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${ALLOWED_STATUSES.join(", ")}`,
      });
    }

    const account = accountId
      ? Array.isArray(accountId)
        ? accountId.filter((id) => id !== undefined)
        : [accountId]
      : [];

    const tagsArray = Array.isArray(tags) ? tags : tags ? [tags] : [];
    const transactionCategoryId = Array.isArray(categoryId)
      ? categoryId.filter((id) => id !== undefined && id !== null)
      : categoryId
      ? [categoryId]
      : [];

    if (transactionCategoryId.length > 0) {
      const category = await CategoryService.getCategoryById(
        transactionCategoryId[0]
      );
      if (!category) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid category ID" });
      }
    }

    if (personId) {
      const person = await PersonService.getPersonById(personId);
      if (!person) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid person ID" });
      }
    }

    const transaction = await TransactionService.createTransaction({
      title,
      amount,
      status: status || "pending",
      date,
      transactionType,
      categoryId:
        transactionCategoryId.length > 0
          ? transactionCategoryId[0]
          : undefined,
      personId,
      tags: tagsArray,
      accountId,
    });
    return res.status(201).json({ success: true, transaction });
  } catch (error) {
    console.error("Error creating transaction:", error);
    if (isClientInputError(error)) {
      return res
        .status(400)
        .json({ success: false, message: (error as Error).message });
    }
    return res
      .status(500)
      .json({ success: false, message: "Error creating transaction" });
  }
};

export const getTransactions = async (req: Request, res: Response) => {
  try {
    const order = (req.query.order as [string, "ASC" | "DESC"]) || [
      ["date", "DESC"],
      ["id", "ASC"],
    ];
    const pageAsNumber = Number.parseInt(req.query.page as string);
    const sizeAsNumber = Number.parseInt(
      (req.query.size ?? req.query.limit) as string
    );
    const query = req.query.query as string | undefined;
    const status = req.query.status as string | undefined;
    const page =
      !Number.isNaN(pageAsNumber) && pageAsNumber > 0 ? pageAsNumber : 1;
    const size =
      !Number.isNaN(sizeAsNumber) && sizeAsNumber > 0 ? sizeAsNumber : 10;

    const result = await TransactionService.getTransactions({
      order,
      page,
      size,
      query,
      status,
    });

    return res.status(200).json({
      success: true,
      result,
    });
  } catch (error) {
    console.error("Error retrieving transactions:", error);
    return res
      .status(500)
      .json({ success: false, message: "Error retrieving transactions" });
  }
};

export const getTransactionById = async (req: Request, res: Response) => {
  const transactionId = req.params.id;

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
};

export const updateTransaction = async (req: Request, res: Response) => {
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
    const existingTransaction = await TransactionService.getTransactionById(
      transactionId
    );
    if (!existingTransaction) {
      return res
        .status(404)
        .json({ success: false, message: "Transaction not found" });
    }

    if (status && !ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${ALLOWED_STATUSES.join(", ")}`,
      });
    }

    // `=== undefined` (not `??`) is deliberate: `??` treats an explicit
    // `null` from the client the same as a field that was never sent,
    // silently reverting it back to the existing value — making it
    // impossible to ever clear a nullable field (amount, transactionType,
    // accountId) via update. TransactionForm's "Handle Later" path sends
    // e.g. `amount: formData.amount || null` intending to clear it, but
    // the old value always won instead.
    const updatedTransactionData: any = {
      title: title === undefined ? existingTransaction.title : title,
      amount: amount === undefined ? existingTransaction.amount : amount,
      date: date ? new Date(date) : existingTransaction.date,
      transactionType:
        transactionType === undefined
          ? existingTransaction.transactionType
          : transactionType,
      status: status || existingTransaction.status,
      accountId:
        accountId === undefined ? existingTransaction.accountId : accountId,
      tags,
    };
    if (status === "later") {
      updatedTransactionData.status = "later";
    }
    if (personId) {
      const personExists = await PersonService.getPersonById(personId);
      if (!personExists) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid person ID" });
      }
      updatedTransactionData.personId = personId;
    }

    if (categoryId) {
      const categoryExists = await CategoryService.getCategoryById(
        categoryId
      );
      if (!categoryExists) {
        return res
          .status(400)
          .json({ success: false, message: "Category not found" });
      }
      updatedTransactionData.categoryId = categoryId;
    }

    // Not gating on the returned affected-row count here: MySQL reports 0
    // affected rows when an UPDATE matches a row but every column value is
    // already identical to what's being set (e.g. clearing a field that's
    // already null) — that's a legitimate no-op success, not a failure.
    // Existence was already confirmed above, so if this didn't throw, it
    // succeeded.
    await TransactionService.updateTransaction(
      transactionId,
      updatedTransactionData
    );

    // Tag sync is handled entirely inside TransactionService.updateTransaction
    // (via upsertTransactionTag) — do not duplicate that work here.

    const updatedTransaction = await TransactionService.getTransactionById(
      transactionId
    );

    return res
      .status(200)
      .json({ success: true, transaction: updatedTransaction });
  } catch (error) {
    console.error("Error updating transaction:", error);
    if (isClientInputError(error)) {
      return res
        .status(400)
        .json({ success: false, message: (error as Error).message });
    }
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

export const deleteTransaction = async (req: Request, res: Response) => {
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
};

export const bulkInsertTransactions = async (req: Request, res: Response) => {
  try {
    const { transactions } = req.body;

    if (!Array.isArray(transactions) || transactions.length === 0) {
      return res.status(400).json({ message: "No transactions provided" });
    }

    const validTransactions = transactions.filter(
      (transaction: any) => transaction.title && transaction.date
    );

    if (validTransactions.length === 0) {
      return res
        .status(400)
        .json({ message: "No valid transactions found." });
    }

    const createdTransactions = await Transaction.bulkCreate(
      validTransactions
    );
    return res.status(201).json({
      message: "Transactions inserted successfully",
      data: createdTransactions,
    });
  } catch (error) {
    console.error("Bulk insert error:", error);
    if (isClientInputError(error)) {
      return res.status(400).json({ message: (error as Error).message });
    }
    return res.status(500).json({
      message: "Failed to insert transactions.",
    });
  }
};
