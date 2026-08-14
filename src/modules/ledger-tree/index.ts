import { Router } from "express";
import { fetchLedgerTree } from "./service.js";

export const ledgerTreeRouter = Router();

// GET /ledger-tree (or /api/ledger-tree)
ledgerTreeRouter.get("/", async (_req, res) => {
  try {
    const data = await fetchLedgerTree();
    res.status(200).json(data);
  }
  catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});
