import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";
import { logger } from "../utils/logger";

export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
) => {
  const isAppError = err instanceof AppError;
  const statusCode = isAppError ? err.statusCode : 500;
  const message = err instanceof Error ? err.message : "Something went wrong!";

  logger.error(message, {
    requestId: req.id,
    method: req.method,
    path: req.originalUrl,
    statusCode,
    stack: err instanceof Error ? err.stack : undefined,
  });

  const isProduction = process.env.NODE_ENV === "production";

  res.status(statusCode).json({
    success: false,
    message: isProduction && !isAppError ? "Something went wrong!" : message,
    ...(isProduction ? {} : { stack: err instanceof Error ? err.stack : undefined }),
  });
};
