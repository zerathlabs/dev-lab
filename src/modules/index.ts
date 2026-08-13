import { Router } from "express";
import { healthRouter } from "./health/index.js";
import { jsonTestRouter } from "./json-test/index.js";
import { tablesRouter } from "./tables/index.js";

export const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/tables", tablesRouter);
apiRouter.use("/test-json", jsonTestRouter);
