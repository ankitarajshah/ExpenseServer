// services/accountService.ts
import { Account } from "../models/account";

export class AccountService {
  static async getAllAccounts() {
    try {
      const accounts = await Account.findAll();
      // console.log(accounts, "Account service");
      return accounts;
    } catch (error) {
      throw new Error(
        "Error fetching accounts: " +
          (error instanceof Error ? error.message : "Unknown error")
      );
    }
  }

  // Add more methods as needed, e.g., create, update, delete accounts
  static async createAccount(accountData: any) {
    try {
      const account = await Account.create(accountData);
      return account;
    } catch (error) {
      throw new Error(
        "Error creating account: " +
          +(error instanceof Error ? error.message : "Unknown error")
      );
    }
  }

  // Example of method to delete an account
  static async deleteAccount(id: string) {
    try {
      const result = await Account.destroy({ where: { id } });
      return result; // Returns number of rows deleted
    } catch (error) {
      throw new Error(
        "Error deleting account: " +
          +(error instanceof Error ? error.message : "Unknown error")
      );
    }
  }
}
