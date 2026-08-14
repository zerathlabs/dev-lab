import type { NextFunction, Request, Response } from "express";
import { Logger } from "../utils/logger/index.js";

/**
 * Centralized Global Error Handling Middleware
 */
export function errorMiddleware(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  Logger.error("Unhandled Error caught in Global Error Middleware", err);

  res.status(500).json({
    success: false,
    error: err.message || "Internal Server Error",
  });
}
