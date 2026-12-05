import { Router } from "express";
import { healthRouter } from "./health.js";
import { versionRouter } from "./version.js";
import { authRouter } from "./auth.js";

export const apiRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use(versionRouter);
apiRouter.use("/auth", authRouter);
