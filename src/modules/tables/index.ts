import { Router } from "express";
import {
  fetchDatabaseSummary,
  fetchTableData,
  fetchTableDetails,
  fetchUserTables,
} from "./service.js";

export const tablesRouter = Router();

// List and search tables: GET /tables?search=emp&details=true
tablesRouter.get("/", async (req, res) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search : undefined;
    const details = req.query.details === "true";

    const data = await fetchUserTables({ search, details });
    res.status(200).json(data);
  }
  catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});

// Database summary: GET /tables/summary
tablesRouter.get("/summary", async (_req, res) => {
  try {
    const data = await fetchDatabaseSummary();
    res.status(200).json(data);
  }
  catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});

// Get table columns & key constraints: GET /tables/:tableName
tablesRouter.get("/:tableName", async (req, res) => {
  try {
    const { tableName } = req.params;
    const data = await fetchTableDetails(tableName);
    res.status(200).json(data);
  }
  catch (error) {
    res.status(404).json({
      success: false,
      error: (error as Error).message,
    });
  }
});

// Preview sample rows: GET /tables/:tableName/data?limit=10&offset=0
tablesRouter.get("/:tableName/data", async (req, res) => {
  try {
    const { tableName } = req.params;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
    const offset = req.query.offset ? parseInt(req.query.offset as string, 10) : 0;

    const data = await fetchTableData(tableName, limit, offset);
    res.status(200).json(data);
  }
  catch (error) {
    res.status(400).json({
      success: false,
      error: (error as Error).message,
    });
  }
});
