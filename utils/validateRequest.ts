import { NextFunction, Request, Response } from "express";
import { ZodSchema } from "zod";
import { AppError } from "./AppError";

type Source = "body" | "query" | "params";

export const validateRequest = (schema: ZodSchema, source: Source = "body") => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const message = result.error.issues
        .map((issue) => `${issue.path.join(".") || source}: ${issue.message}`)
        .join("; ");
      return next(new AppError(message, 400));
    }
    req[source] = result.data;
    next();
  };
};
