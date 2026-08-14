import type { NextFunction, Request, RequestHandler, Response } from "express";

export type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<unknown> | unknown;

/**
 * Express async handler wrapper utility.
 * Wraps asynchronous Express route handlers to automatically catch rejected promises
 * and forward errors to Express centralized error middleware via next(err).
 */
export function tryCatch(fn: AsyncRequestHandler): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Alias export for PascalCase usage.
 */
export const TryCatch = tryCatch;
