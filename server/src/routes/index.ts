import { Router } from "express";
import { healthRouter } from "./health.js";
import { versionRouter } from "./version.js";

export const apiRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use(versionRouter);
