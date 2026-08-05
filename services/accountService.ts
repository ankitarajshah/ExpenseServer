import { Account } from "../models/account";
import { Transaction } from "../models";
import { AppError } from "../utils/AppError";

export const getAllAccounts = async () => {
  try {
    const accounts = await Account.findAll();
    return accounts;
  } catch (error) {
    throw new Error(
      "Error fetching accounts: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

export const createAccount = async (name: string, accNumber: string) => {
  if (!name || !accNumber) {
    throw new AppError("Name and account number are required.", 400);
  }

  try {
    const newAccount = await Account.create({
      name,
      accNumber,
    });
    return newAccount;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new Error(
      "Error creating account: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

export const getAccountById = async (accountId: string) => {
  try {
    const account = await Account.findOne({
      where: { id: accountId },
    });
    return account;
  } catch (error) {
    console.error("Error in getAccountById service:", error);
    throw new Error("Error retrieving account");
  }
};

export const deleteAccount = async (id: string) => {
  try {
    const referencingTransactions = await Transaction.count({
      where: { accountId: id },
    });
    if (referencingTransactions > 0) {
      throw new AppError(
        "This account is used by existing transactions and cannot be deleted.",
        400
      );
    }

    const result = await Account.destroy({ where: { id } });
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
