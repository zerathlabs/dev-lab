import { Router } from "express";
import { healthRouter } from "./health/index.js";
import { jsonTestRouter } from "./json-test/index.js";
import { ledgerTreeRouter } from "./ledger-tree/index.js";
import { tablesRouter } from "./tables/index.js";

export const apiRouter = Router();

const apiRoutes: Array<{ path: string; router: Router }> = [
  { path: "/health", router: healthRouter },
  { path: "/tables", router: tablesRouter },
  { path: "/test-json", router: jsonTestRouter },
  { path: "/ledger-tree", router: ledgerTreeRouter },
];

apiRoutes.forEach(({ path, router }) => {
  apiRouter.use(path, router);
});
