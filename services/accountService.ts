
import { Account } from "../models/account";
import { Transaction } from "../models";
import { AppError } from "../utils/AppError";

export class AccountService {
  static async getAllAccounts() {
    try {
      const accounts = await Account.findAll();
      return accounts;
    } catch (error) {
      throw new Error(
        "Error fetching accounts: " +
          (error instanceof Error ? error.message : "Unknown error")
      );
    }
  }

  static async createAccount(name: string, accNumber: string) {
    try {
      const newAccount = await Account.create({
        name,
        accNumber,
      });
      return newAccount;
    } catch (error) {
      throw new Error(
        "Error creating account: " +
          (error instanceof Error ? error.message : "Unknown error")
      );
    }
  }
  static async getAccountById(accountId: string) {
    try {
      const account = await Account.findOne({
        where: { id: accountId },
      });
      return account;
    } catch (error) {
      console.error("Error in getAccountById service:", error);
      throw new Error("Error retrieving account");
    }
  }

  static async deleteAccount(id: string) {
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
  }
}
