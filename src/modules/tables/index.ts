import { Router } from "express";
import { fetchUserTables } from "./service.js";

export const tablesRouter = Router();

tablesRouter.get("/", async (_req, res) => {
  try {
    const data = await fetchUserTables();
    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});
