import type { Request, Response } from "express";

/**
 * 404 Catch-All Middleware for handling unmatched routes
 */
export function notFoundMiddleware(_req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    error: "Resource or endpoint not found",
  });
}
