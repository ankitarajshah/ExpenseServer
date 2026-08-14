import { Request, Response, NextFunction } from "express";
import * as SystemSettingService from "../services/systemSettingService";
import { AppError } from "../utils/AppError";
import { catchAsync } from "../utils/catchAsync";

// Applied only to the 5 legacy resource routers (accounts/categories/
// persons/tags/transactions) in app.ts — never to /api/auth or /api/admin,
// so an admin can always still log in and flip this back off.
//
// Wrapped in catchAsync: this is registered directly with app.use(), not
// behind a route handler, so a rejected promise here (e.g. a transient DB
// error from the settings lookup) would otherwise never reach next(err) —
// the request would just hang instead of getting a clean 500.
export const maintenanceMode = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    if (await SystemSettingService.isMaintenanceModeEnabled()) {
      return next(new AppError("Service temporarily unavailable for maintenance.", 503));
    }
    next();
  }
);
