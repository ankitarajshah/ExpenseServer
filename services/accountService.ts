// services/accountService.ts
import { Account } from "../models/account";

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
          +(error instanceof Error ? error.message : "Unknown error")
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
      const result = await Account.destroy({ where: { id } });
      return result;
    } catch (error) {
      throw new Error(
        "Error deleting account: " +
          +(error instanceof Error ? error.message : "Unknown error")
      );
    }
  }
}
