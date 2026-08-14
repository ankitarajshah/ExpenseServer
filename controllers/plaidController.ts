import { Request, Response } from "express";
import * as PlaidService from "../services/plaidService";
import { catchAsync } from "../utils/catchAsync";

const actionMeta = (req: Request) => ({
  ipAddress: req.ip ?? null,
  userAgent: req.get("user-agent") ?? null,
});

export const createLinkToken = catchAsync(async (req: Request, res: Response) => {
  const linkToken = await PlaidService.createLinkToken(req.user!.id);
  res.status(200).json({ success: true, linkToken });
});

export const exchangePublicToken = catchAsync(async (req: Request, res: Response) => {
  const { publicToken } = req.body;
  const item = await PlaidService.exchangePublicToken(req.user!.id, publicToken, actionMeta(req));
  res.status(201).json({ success: true, item });
});

export const listItems = catchAsync(async (req: Request, res: Response) => {
  const items = await PlaidService.listItems(req.user!.id);
  const transactions = await PlaidService.listTransactions(req.user!.id);
  res.status(200).json({ success: true, items, transactions });
});

export const syncTransactions = catchAsync(async (req: Request, res: Response) => {
  const result = await PlaidService.syncTransactions(
    req.params.id,
    req.user!.id,
    actionMeta(req)
  );
  res.status(200).json({ success: true, ...result });
});

export const removeItem = catchAsync(async (req: Request, res: Response) => {
  await PlaidService.removeItem(req.params.id, req.user!.id, actionMeta(req));
  res.status(200).json({ success: true, message: "Bank connection removed." });
});
