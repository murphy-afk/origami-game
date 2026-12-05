import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate.js";

const versionQuerySchema = z.object({
  pretty: z.literal("1").optional(),
});

function readVersion(): string {
  const pkgPath = fileURLToPath(new URL("../../package.json", import.meta.url));
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as { version?: string };
  return pkg.version ?? "0.0.0";
}

export const versionRouter = Router();

versionRouter.get("/version", validate("query", versionQuerySchema), (req, res) => {
  const payload = {
    version: readVersion(),
    node: process.version,
    env: process.env.NODE_ENV ?? "development",
  };
  const pretty = res.locals.validatedQuery?.pretty === "1";
  res.type("json").send(pretty ? JSON.stringify(payload, null, 2) : JSON.stringify(payload));
});
