
import { Request, Response } from "express";
import { AccountService } from "../services/accountService";
import { AppError } from "../utils/AppError";

export class AccountController {
 
  static async getAllAccount(req: Request, res: Response) {
    try {
      const accounts = await AccountService.getAllAccounts();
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
      const { name, accNumber } = req.body;
      const account = await AccountService.createAccount(name, accNumber);
      return res.status(201).json(account);
    } catch (error: any) {
      return res.status(400).json({ error: error.message });
    }
  }
  static async getAccountById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const account = await AccountService.getAccountById(id);
      if (!account) {
        return res.status(404).json({ message: "Account not found." });
      }
      return res.status(200).json(account);
    } catch (error: any) {
      return res.status(404).json({ error: error.message });
    }
  }
  static async deleteAccount(req: Request, res: Response) {
    const { id } = req.params;
    try {
      const result = await AccountService.deleteAccount(id);
      if (result) {
        res.status(204).send();
      } else {
        res.status(404).json({ message: "Account not found." });
      }
    } catch (error: unknown) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ message: error.message });
      } else if (error instanceof Error) {
        res.status(500).json({ message: error.message });
      } else {
        res.status(500).json({ message: "An unknown error occurred." });
      }
    }
  }
}
