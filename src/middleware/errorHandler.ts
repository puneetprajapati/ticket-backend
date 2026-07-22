import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { AppError } from "../lib/errors";

function isDuplicateKeyError(err: unknown): err is { code: number } {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code: number }).code === 11000
  );
}

function formatMongooseValidationError(
  err: mongoose.Error.ValidationError
): string {
  return Object.values(err.errors)
    .map((e) => e.message)
    .join("; ");
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: { message: err.message, code: err.code },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        message:
          err.errors.map((e) => e.message).join("; ") || "Validation failed",
        code: "VALIDATION_ERROR",
      },
    });
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    res.status(400).json({
      error: {
        message: formatMongooseValidationError(err),
        code: "VALIDATION_ERROR",
      },
    });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({
      error: {
        message: `Invalid ${err.path}`,
        code: "INVALID_ID",
      },
    });
    return;
  }

  if (isDuplicateKeyError(err)) {
    res.status(409).json({
      error: {
        message: "Duplicate value violates a unique constraint",
        code: "DUPLICATE_KEY",
      },
    });
    return;
  }

  console.error(err);
  res.status(500).json({
    error: { message: "Internal server error", code: "INTERNAL_ERROR" },
  });
}
