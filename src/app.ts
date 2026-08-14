import cors from "cors";
import express from "express";
import { healthRouter } from "./modules/health/index.js";
import { apiRouter } from "./modules/index.js";
import { jsonTestRouter } from "./modules/json-test/index.js";
import { tablesRouter } from "./modules/tables/index.js";

export const app = express();

// Enable CORS for team testing across local network
app.use(cors());
app.use(express.json());

// Base root endpoint
app.get("/", (_req, res) => {
  res.status(200).json({
    status: "OK",
    service: "oracle-playground",
    message: "Oracle DB Playground API ready for testing",
  });
});

// Mount modular API routes under /api
app.use("/api", apiRouter);

// Direct top-level routes for quick testing
app.use("/health", healthRouter);
app.use("/tables", tablesRouter);
app.use("/test-json", jsonTestRouter);

// 404 Catch-All Middleware for unmatched routes
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: "Resource or endpoint not found",
  });
});

// Centralized Global Error Handling Middleware
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    res.status(500).json({
      success: false,
      error: err.message || "Internal Server Error",
    });
  },
);
