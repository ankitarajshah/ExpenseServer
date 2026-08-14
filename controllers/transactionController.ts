import { Request, Response } from "express";
import * as TransactionService from "../services/transactionService";
import { TagInput, UpdateTransactionData as TransactionUpdatePayload } from "../services/transactionService";
import * as CategoryService from "../services/categoryService";
import * as PersonService from "../services/personService";
import * as AccountService from "../services/accountService";
import * as SystemSettingService from "../services/systemSettingService";
import { Account, Category, Person, Transaction } from "../models";
import { Op, Sequelize, ValidationError, ForeignKeyConstraintError } from "sequelize";

const ALLOWED_STATUSES = ["completed", "pending", "later"];
// Transaction history can legitimately run larger than an admin user list,
// so this is higher than adminController's MAX_LIMIT — but still bounded,
// unlike before, where `size`/`limit` passed straight through to Sequelize's
// `limit` with no ceiling (?size=5000000 forced a near-unbounded query).
const MAX_TRANSACTIONS_LIMIT = 500;

// Sequelize throws these for malformed input the route hasn't already
// caught by hand (an invalid ENUM value slipping past validation, a
// non-existent accountId reaching the FK constraint, etc.) — they're client
// mistakes, not server failures, so they should surface as 400s rather than
// falling through to the generic 500 in each catch block below.
const isClientInputError = (error: unknown): boolean =>
  error instanceof ValidationError || error instanceof ForeignKeyConstraintError;

// `null`/undefined/"" must stay valid — TransactionForm's "Handle Later" flow
// explicitly clears amount to null when deferring a transaction's details
// (see handleMarkLater client-side). Only a *provided* non-positive value is
// rejected. This was previously unchecked entirely: the client always
// requires a positive amount before submitting, but a direct API call could
// persist a negative or zero amount with nothing on the server to stop it.
const isInvalidAmount = (amount: unknown): boolean => {
  if (amount === undefined || amount === null || amount === "") return false;
  const numericAmount = typeof amount === "number" ? amount : Number(amount);
  return Number.isNaN(numericAmount) || numericAmount <= 0;
};

// personId/categoryId must be normalized to a single id BEFORE ownership is
// checked, not after — checking ownership against a raw client-supplied
// array (Sequelize treats `where: { id: [...] }` as an IN-clause) lets a
// request pass validation because ONE element belongs to the caller while a
// DIFFERENT element (e.g. another tenant's id) is the one actually written.
// Normalizing first guarantees the id that's validated is exactly the id
// that's persisted.
const firstIfArray = <T>(value: T | T[] | undefined | null): T | undefined | null =>
  Array.isArray(value) ? value[0] : value;
interface CreateTransactionData {
  title: string;
  date: string;
  amount?: number | null;
  categoryId?: string | null;
  personId?: string | null;
  transactionType?: string | null;
  tags?: TagInput[];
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
  tags?: TagInput[];
  accountId: string;
  status: "completed" | "pending" | "later";
}
interface Filter {
  field: string;
  operator: string;
  value: string | number;
}

// One row of the raw client-supplied bulk-insert payload — deliberately
// loose (every field optional, index signature) since this is validated
// row-by-row below rather than trusted as already well-formed.
interface BulkTransactionRow {
  title?: string;
  date?: string;
  amount?: number | null;
  categoryId?: string | null;
  accountId?: string | null;
  personId?: string | null;
  transactionType?: string | null;
  status?: "completed" | "pending" | "later";
  [key: string]: unknown;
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

  const userId = req.user!.id;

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

    if (isInvalidAmount(amount)) {
      return res
        .status(400)
        .json({ success: false, message: "Amount must be a positive number." });
    }

    const accountIdString = Array.isArray(accountId) ? accountId[0] : accountId;

    const tagsArray = Array.isArray(tags) ? tags : tags ? [tags] : [];
    const transactionCategoryId = Array.isArray(categoryId)
      ? categoryId.filter((id) => id !== undefined && id !== null)
      : categoryId
      ? [categoryId]
      : [];

    if (transactionCategoryId.length > 0) {
      const category = await CategoryService.getCategoryById(
        transactionCategoryId[0],
        userId
      );
      if (!category) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid category ID" });
      }
    }

    const personIdString = firstIfArray(personId);
    if (personIdString) {
      const person = await PersonService.getPersonById(personIdString, userId);
      if (!person) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid person ID" });
      }
    }

    // Previously unvalidated — a client could reference another tenant's
    // account id here, since the FK alone doesn't care whose account it is.
    if (accountIdString) {
      const account = await AccountService.getAccountById(accountIdString, userId);
      if (!account) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid account ID" });
      }
    }

    const transaction = await TransactionService.createTransaction(
      {
        title,
        amount,
        status: status || "pending",
        date,
        transactionType,
        categoryId:
          transactionCategoryId.length > 0
            ? transactionCategoryId[0]
            : undefined,
        personId: personIdString,
        tags: tagsArray,
        accountId: accountIdString,
      },
      userId
    );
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
      !Number.isNaN(sizeAsNumber) && sizeAsNumber > 0
        ? Math.min(sizeAsNumber, MAX_TRANSACTIONS_LIMIT)
        : 10;

    const result = await TransactionService.getTransactions({
      order,
      page,
      size,
      query,
      status,
      userId: req.user!.id,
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
      transactionId,
      req.user!.id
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
  const userId = req.user!.id;
  const accountIdValue = firstIfArray(accountId);
  const personIdValue = firstIfArray(personId);
  const categoryIdValue = firstIfArray(categoryId);

  try {
    const existingTransaction = await TransactionService.getTransactionById(
      transactionId,
      userId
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

    if (isInvalidAmount(amount)) {
      return res
        .status(400)
        .json({ success: false, message: "Amount must be a positive number." });
    }

    // `=== undefined` (not `??`) is deliberate: `??` treats an explicit
    // `null` from the client the same as a field that was never sent,
    // silently reverting it back to the existing value — making it
    // impossible to ever clear a nullable field (amount, transactionType,
    // accountId) via update. TransactionForm's "Handle Later" path sends
    // e.g. `amount: formData.amount || null` intending to clear it, but
    // the old value always won instead.
    const updatedTransactionData: TransactionUpdatePayload = {
      title: title === undefined ? existingTransaction.title : title,
      amount: amount === undefined ? existingTransaction.amount : amount,
      date: date ? new Date(date) : existingTransaction.date,
      transactionType:
        transactionType === undefined
          ? existingTransaction.transactionType
          : transactionType,
      status: status || existingTransaction.status,
      accountId:
        accountIdValue === undefined ? existingTransaction.accountId : accountIdValue,
      tags,
    };
    if (status === "later") {
      updatedTransactionData.status = "later";
    }
    // `!== undefined` (not truthy) so an explicit `null` clears the field —
    // same reasoning as the amount/transactionType/accountId fields above —
    // and only a real (non-null) id ever reaches the ownership check, so a
    // client can't smuggle a different id past validation via an array.
    if (personIdValue !== undefined) {
      if (personIdValue !== null) {
        const personExists = await PersonService.getPersonById(personIdValue, userId);
        if (!personExists) {
          return res
            .status(400)
            .json({ success: false, message: "Invalid person ID" });
        }
      }
      updatedTransactionData.personId = personIdValue;
    }

    if (categoryIdValue !== undefined) {
      if (categoryIdValue !== null) {
        const categoryExists = await CategoryService.getCategoryById(categoryIdValue, userId);
        if (!categoryExists) {
          return res
            .status(400)
            .json({ success: false, message: "Category not found" });
        }
      }
      updatedTransactionData.categoryId = categoryIdValue;
    }

    // Same cross-tenant guard as createTransaction — validate a newly
    // supplied accountId belongs to this user before letting it through.
    if (
      accountIdValue !== undefined &&
      accountIdValue !== null &&
      accountIdValue !== existingTransaction.accountId
    ) {
      const accountExists = await AccountService.getAccountById(accountIdValue, userId);
      if (!accountExists) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid account ID" });
      }
    }

    // Not gating on the returned affected-row count here: MySQL reports 0
    // affected rows when an UPDATE matches a row but every column value is
    // already identical to what's being set (e.g. clearing a field that's
    // already null) — that's a legitimate no-op success, not a failure.
    // Existence was already confirmed above, so if this didn't throw, it
    // succeeded.
    await TransactionService.updateTransaction(
      transactionId,
      updatedTransactionData,
      userId
    );

    // Tag sync is handled entirely inside TransactionService.updateTransaction
    // (via upsertTransactionTag) — do not duplicate that work here.

    const updatedTransaction = await TransactionService.getTransactionById(
      transactionId,
      userId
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
      transactionId,
      req.user!.id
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

    const userId = req.user!.id;
    const validTransactions = (transactions as BulkTransactionRow[])
      .filter(
        (transaction): transaction is BulkTransactionRow & { title: string; date: string } =>
          Boolean(transaction.title && transaction.date) && !isInvalidAmount(transaction.amount)
      )
      // `userId` last so it always wins over anything a client tried to set
      // per-row — ownership is server-decided, never client-supplied. `date`
      // converted and `status` defaulted the same way createTransaction already does.
      .map((transaction) => ({
        ...transaction,
        date: new Date(transaction.date),
        status: transaction.status || "pending",
        userId,
      }));

    if (validTransactions.length === 0) {
      return res
        .status(400)
        .json({ message: "No valid transactions found." });
    }

    const maxBulkInsertSize = await SystemSettingService.getMaxBulkInsertSize();
    if (validTransactions.length > maxBulkInsertSize) {
      return res.status(400).json({
        message: `Bulk insert is limited to ${maxBulkInsertSize} transactions per request.`,
      });
    }

    // This endpoint calls Transaction.bulkCreate() directly rather than
    // going through TransactionService.createTransaction, so it doesn't
    // get that function's per-row accountId/categoryId/personId ownership
    // checks for free — without this, a client could bulk-insert rows
    // referencing another tenant's account/category/person and get that
    // tenant's data back embedded in the response via the association
    // `include` on later reads.
    const distinctIds = (field: "accountId" | "categoryId" | "personId") =>
      Array.from(
        new Set(
          validTransactions
            .map((t) => t[field])
            .filter((id: unknown): id is string => typeof id === "string" && id.length > 0)
        )
      );

    const [accountIds, categoryIds, personIds] = [
      distinctIds("accountId"),
      distinctIds("categoryId"),
      distinctIds("personId"),
    ];

    const [ownedAccounts, ownedCategories, ownedPersons] = await Promise.all([
      accountIds.length
        ? Account.findAll({ where: { id: accountIds, userId }, attributes: ["id"] })
        : [],
      categoryIds.length
        ? Category.findAll({ where: { id: categoryIds, userId }, attributes: ["id"] })
        : [],
      personIds.length
        ? Person.findAll({ where: { id: personIds, userId }, attributes: ["id"] })
        : [],
    ]);

    const ownedAccountIds = new Set(ownedAccounts.map((a) => a.id));
    const ownedCategoryIds = new Set(ownedCategories.map((c) => c.id));
    const ownedPersonIds = new Set(ownedPersons.map((p) => p.id));

    const hasInvalidReference = validTransactions.some(
      (t) =>
        (t.accountId && !ownedAccountIds.has(t.accountId)) ||
        (t.categoryId && !ownedCategoryIds.has(t.categoryId)) ||
        (t.personId && !ownedPersonIds.has(t.personId))
    );
    if (hasInvalidReference) {
      return res.status(400).json({
        message: "One or more transactions reference an invalid account, category, or person.",
      });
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
