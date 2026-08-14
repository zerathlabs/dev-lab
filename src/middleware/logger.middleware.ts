import type { NextFunction, Request, Response } from "express";
import { Logger } from "../utils/logger/index.js";

export type LoggerMiddlewareOptions = {
  /**
   * Optional array of route paths to skip logging (e.g., ['/health', '/api/health'])
   */
  skipPaths?: string[];
};

export function loggerMiddleware(options: LoggerMiddlewareOptions = {}) {
  const skipPaths = new Set(options.skipPaths || []);

  return (req: Request, res: Response, next: NextFunction): void => {
    const startTime = process.hrtime.bigint();
    const { method, originalUrl, url } = req;
    const requestPath = originalUrl || url;

    if (skipPaths.has(requestPath)) {
      return next();
    }

    res.on("finish", () => {
      const endTime = process.hrtime.bigint();
      // Calculate duration in milliseconds with floating precision
      const durationMs = Number(endTime - startTime) / 1_000_000;

      // Add response time header if headers aren't sent yet
      if (!res.headersSent) {
        res.setHeader("X-Response-Time", `${durationMs.toFixed(2)}ms`);
      }

      const statusCode = res.statusCode;
      const contentLength = res.getHeader("content-length");
      const ip = req.ip || req.socket.remoteAddress;

      Logger.http(method, requestPath, statusCode, durationMs, {
        ...(contentLength ? { size: contentLength } : {}),
        ...(ip ? { ip } : {}),
      });
    });

    next();
  };
}
