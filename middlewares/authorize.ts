import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError";

// Not wired into any route yet — built now for reuse by the future admin
// panel (Milestone 4), same as authenticate.ts was built ahead of the
// userId-retrofit milestone that will actually apply it broadly.
export const authorize = (...allowedRoles: Array<"user" | "admin">) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError("Authentication required.", 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError("You don't have permission to do this.", 403));
    }
    next();
  };
};
