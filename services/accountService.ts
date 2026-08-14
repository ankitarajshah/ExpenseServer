import { UniqueConstraintError } from "sequelize";
import { Account, AccountType } from "../models/account";
import { Transaction } from "../models";
import { AppError } from "../utils/AppError";

type CountedTransaction = {
  transactionType: string | null;
  amount?: number | null;
  status: string;
};

// "later" transactions are excluded, matching budgetService's own rule:
// only completed/pending transactions represent money that's actually moved.
// For a cash/bank account a Credit adds money and a Debit removes it — a
// normal asset. For a credit_card account the sign is flipped: a Debit is a
// purchase that increases what's owed, a Credit is a payment/refund that
// reduces it — a liability, not an asset.
const computeBalance = (
  account: Pick<Account, "accountType" | "openingBalance" | "creditLimit">,
  transactions: CountedTransaction[]
): { balance: number; owed: number | null; availableCredit: number | null } => {
  const counted = transactions.filter((t) => t.status !== "later");
  const credits = counted
    .filter((t) => t.transactionType === "Credit")
    .reduce((sum, t) => sum + (t.amount ?? 0), 0);
  const debits = counted
    .filter((t) => t.transactionType === "Debit")
    .reduce((sum, t) => sum + (t.amount ?? 0), 0);

  if (account.accountType === "credit_card") {
    const owed = account.openingBalance + debits - credits;
    return {
      balance: -owed,
      owed,
      availableCredit: account.creditLimit != null ? account.creditLimit - owed : null,
    };
  }

  return {
    balance: account.openingBalance + credits - debits,
    owed: null,
    availableCredit: null,
  };
};

const withBalance = (account: Account, transactions: CountedTransaction[]) => ({
  ...account.toJSON(),
  ...computeBalance(account, transactions),
});

export const getAllAccounts = async (userId: string) => {
  try {
    const accounts = await Account.findAll({ where: { userId } });
    const transactions = await Transaction.findAll({
      where: { userId },
      attributes: ["accountId", "transactionType", "amount", "status"],
    });

    const transactionsByAccount = new Map<string, CountedTransaction[]>();
    transactions.forEach((t) => {
      if (!t.accountId) return;
      const bucket = transactionsByAccount.get(t.accountId) ?? [];
      bucket.push(t);
      transactionsByAccount.set(t.accountId, bucket);
    });

    return accounts.map((account) =>
      withBalance(account, transactionsByAccount.get(account.id) ?? [])
    );
  } catch (error) {
    throw new Error(
      "Error fetching accounts: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

const MIN_PAYMENT_DUE_DAY = 1;
const MAX_PAYMENT_DUE_DAY = 31;

// Previously unchecked entirely — only the client blocked a negative
// opening balance... actually opening balance itself has no sign
// restriction (an overdrawn starting balance is legitimate), it just has to
// be a real finite number. creditLimit/paymentDueDay do have real bounds
// the client already enforces client-side; a direct API call had nothing
// stopping a negative limit or a due-day of 999 from persisting.
const assertValidAccountBounds = (input: {
  openingBalance?: number;
  creditLimit?: number | null;
  paymentDueDay?: number | null;
}) => {
  if (input.openingBalance !== undefined && !Number.isFinite(input.openingBalance)) {
    throw new AppError("Opening balance must be a number.", 400);
  }
  if (input.creditLimit != null && (!Number.isFinite(input.creditLimit) || input.creditLimit <= 0)) {
    throw new AppError("Credit limit must be a positive number.", 400);
  }
  if (
    input.paymentDueDay != null &&
    (!Number.isInteger(input.paymentDueDay) ||
      input.paymentDueDay < MIN_PAYMENT_DUE_DAY ||
      input.paymentDueDay > MAX_PAYMENT_DUE_DAY)
  ) {
    throw new AppError(
      `Payment due day must be between ${MIN_PAYMENT_DUE_DAY} and ${MAX_PAYMENT_DUE_DAY}.`,
      400
    );
  }
};

interface CreateAccountInput {
  name: string;
  accountType?: AccountType;
  accNumber?: string | null;
  openingBalance?: number;
  creditLimit?: number | null;
  paymentDueDay?: number | null;
}

export const createAccount = async (input: CreateAccountInput, userId: string) => {
  const accountType = input.accountType ?? "bank";
  if (!input.name) {
    throw new AppError("Name is required.", 400);
  }
  // Cash has no account number; every other type needs one to stay
  // distinguishable (matches the account-number-required assumption the
  // rest of the app was already built around).
  if (accountType !== "cash" && !input.accNumber) {
    throw new AppError("Account number is required.", 400);
  }
  assertValidAccountBounds({
    openingBalance: input.openingBalance,
    creditLimit: accountType === "credit_card" ? input.creditLimit : undefined,
    paymentDueDay: accountType === "credit_card" ? input.paymentDueDay : undefined,
  });

  try {
    const newAccount = await Account.create({
      name: input.name,
      accountType,
      accNumber: accountType === "cash" ? null : input.accNumber ?? null,
      openingBalance: input.openingBalance ?? 0,
      creditLimit: accountType === "credit_card" ? input.creditLimit ?? null : null,
      paymentDueDay: accountType === "credit_card" ? input.paymentDueDay ?? null : null,
      userId,
    });
    return withBalance(newAccount, []);
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    if (error instanceof UniqueConstraintError) {
      throw new AppError("You already have an account with this number.", 400);
    }
    throw new Error(
      "Error creating account: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

interface UpdateAccountInput {
  name?: string;
  accountType?: AccountType;
  accNumber?: string | null;
  openingBalance?: number;
  creditLimit?: number | null;
  paymentDueDay?: number | null;
}

export const updateAccount = async (id: string, userId: string, input: UpdateAccountInput) => {
  const account = await Account.findOne({ where: { id, userId } });
  if (!account) {
    throw new AppError("Account not found.", 404);
  }

  const nextAccountType = input.accountType ?? account.accountType;
  if (nextAccountType !== "cash" && !(input.accNumber ?? account.accNumber)) {
    throw new AppError("Account number is required.", 400);
  }
  assertValidAccountBounds({
    openingBalance: input.openingBalance,
    creditLimit:
      nextAccountType === "credit_card" ? input.creditLimit ?? account.creditLimit : undefined,
    paymentDueDay:
      nextAccountType === "credit_card" ? input.paymentDueDay ?? account.paymentDueDay : undefined,
  });

  try {
    await account.update({
      ...input,
      accNumber: nextAccountType === "cash" ? null : input.accNumber ?? account.accNumber,
      creditLimit: nextAccountType === "credit_card" ? input.creditLimit ?? account.creditLimit : null,
      paymentDueDay:
        nextAccountType === "credit_card" ? input.paymentDueDay ?? account.paymentDueDay : null,
    });

    const transactions = await Transaction.findAll({
      where: { accountId: id, userId },
      attributes: ["accountId", "transactionType", "amount", "status"],
    });
    return withBalance(account, transactions);
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    if (error instanceof UniqueConstraintError) {
      throw new AppError("You already have an account with this number.", 400);
    }
    throw new Error(
      "Error updating account: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

export const getAccountById = async (accountId: string, userId: string) => {
  try {
    const account = await Account.findOne({
      where: { id: accountId, userId },
    });
    if (!account) return null;

    const transactions = await Transaction.findAll({
      where: { accountId, userId },
      attributes: ["accountId", "transactionType", "amount", "status"],
    });
    return withBalance(account, transactions);
  } catch (error) {
    console.error("Error in getAccountById service:", error);
    throw new Error("Error retrieving account");
  }
};

export const deleteAccount = async (id: string, userId: string) => {
  try {
    const referencingTransactions = await Transaction.count({
      where: { accountId: id, userId },
    });
    if (referencingTransactions > 0) {
      throw new AppError(
        "This account is used by existing transactions and cannot be deleted.",
        400
      );
    }

    const result = await Account.destroy({ where: { id, userId } });
    return result;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new Error(
      "Error deleting account: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};
