import { Router } from "express";
import { executeJsonTest } from "./service.js";

export const jsonTestRouter = Router();

jsonTestRouter.get("/", async (_req, res) => {
  try {
    const data = await executeJsonTest();
    res.status(200).json(data);
  }
  catch (error) {
    res.status(500).json({
      success: false,
      error: (error as Error).message,
    });
  }
});
