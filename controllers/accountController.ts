import { Request, Response } from "express";
import * as AccountService from "../services/accountService";
import { AppError } from "../utils/AppError";

export const getAllAccount = async (req: Request, res: Response) => {
  try {
    const accounts = await AccountService.getAllAccounts(req.user!.id);
    res.status(200).json(accounts);
  } catch (error: unknown) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: "An unknown error occurred." });
    }
  }
};

export const createAccount = async (req: Request, res: Response) => {
  try {
    const { name, accountType, accNumber, openingBalance, creditLimit, paymentDueDay } = req.body;
    const account = await AccountService.createAccount(
      { name, accountType, accNumber, openingBalance, creditLimit, paymentDueDay },
      req.user!.id
    );
    return res.status(201).json(account);
  } catch (error: unknown) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    return res.status(500).json({
      error: error instanceof Error ? error.message : "An unknown error occurred.",
    });
  }
};

export const updateAccount = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, accountType, accNumber, openingBalance, creditLimit, paymentDueDay } = req.body;
    const account = await AccountService.updateAccount(id, req.user!.id, {
      name,
      accountType,
      accNumber,
      openingBalance,
      creditLimit,
      paymentDueDay,
    });
    return res.status(200).json(account);
  } catch (error: unknown) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    return res.status(500).json({
      error: error instanceof Error ? error.message : "An unknown error occurred.",
    });
  }
};

export const getAccountById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const account = await AccountService.getAccountById(id, req.user!.id);
    if (!account) {
      return res.status(404).json({ message: "Account not found." });
    }
    return res.status(200).json(account);
  } catch (error: unknown) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : "An unknown error occurred.",
    });
  }
};

export const deleteAccount = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const result = await AccountService.deleteAccount(id, req.user!.id);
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
};
