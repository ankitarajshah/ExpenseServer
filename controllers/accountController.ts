// controllers/accountController.ts
import { Request, Response } from "express";
import { AccountService } from "../services/accountService";

export class AccountController {
 
  static async getAllAccount(req: Request, res: Response) {
    try {
      const accounts = await AccountService.getAllAccounts();
      // console.log(accounts, "accounts");
      res.status(200).json(accounts);
    } catch (error: unknown) {
      if (error instanceof Error) {
        res.status(500).json({ message: error.message });
      } else {
        res.status(500).json({ message: "An unknown error occurred." });
      }
    }
  }

  static async createAccount(req: Request, res: Response) {
    try {
      const accountData = req.body;
      const newAccount = await AccountService.createAccount(accountData);
      res.status(201).json(newAccount);
    } catch (error: unknown) {
      if (error instanceof Error) {
        res.status(500).json({ message: error.message });
      } else {
        res.status(500).json({ message: "An unknown error occurred." });
      }
    }
  }

  static async deleteAccount(req: Request, res: Response) {
    const { id } = req.params;
    try {
      const result = await AccountService.deleteAccount(id);
      if (result) {
        res.status(204).send(); // No content to send
      } else {
        res.status(404).json({ message: "Account not found." });
      }
    } catch (error: unknown) {
      if (error instanceof Error) {
        res.status(500).json({ message: error.message });
      } else {
        res.status(500).json({ message: "An unknown error occurred." });
      }
    }
  }
}
