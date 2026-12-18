import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { sendError } from "../utils/response";

export class AppError extends Error {
  public statusCode: number;
  public code?: string;
  public details?: any;

  constructor(message: string, statusCode = 400, code?: string, details?: any) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function errorMiddleware(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (res.headersSent) {
    return next(err);
  }

  // Malformed JSON request body from express.json()
  if (
    err?.type === "entity.parse.failed" ||
    (err instanceof SyntaxError && (err as any).status === 400 && "body" in err)
  ) {
    sendError(res, "Invalid JSON request body", 400, "INVALID_JSON");
    return;
  }

  // Zod validation error
  if (err instanceof ZodError || err?.name === "ZodError") {
    const issues = (err as ZodError).issues || [];
    const formattedErrors = issues.map((e: any) => ({
      field: e.path.join("."),
      message: e.message,
    }));
    sendError(res, "Validation failed", 400, "VALIDATION_ERROR", formattedErrors);
    return;
  }

  // Custom AppError
  if (err instanceof AppError) {
    sendError(res, err.message, err.statusCode, err.code, err.details);
    return;
  }

  // Fallback internal server error
  console.error("Unhandled Error:", err);
  const message =
    process.env.NODE_ENV === "production"
      ? "An unexpected internal server error occurred"
      : err.message || "Internal server error";

  sendError(res, message, 500, "INTERNAL_SERVER_ERROR");
}
