import { Router } from "express";
import { checkHealth } from "./service.js";

export const healthRouter = Router();

healthRouter.get("/", async (_req, res) => {
  try {
    const health = await checkHealth();
    res.status(200).json(health);
  }
  catch (error) {
    res.status(500).json({
      status: "error",
      message: (error as Error).message,
    });
  }
});
