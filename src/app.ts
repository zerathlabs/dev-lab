import cors from "cors";
import express from "express";
import { healthRouter } from "./modules/health/index.js";
import { jsonTestRouter } from "./modules/json-test/index.js";
import { apiRouter } from "./modules/index.js";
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
