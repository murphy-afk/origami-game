import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate.js";
import { prisma } from "../db.js";
import { HttpError } from "../http-error.js";

const levelParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const levelsRouter = Router();

levelsRouter.get("/", async (_req, res) => {
  const levels = await prisma.level.findMany({
    orderBy: { order: "asc" },
    select: { id: true, order: true, name: true, difficulty: true, par: true },
  });
  res.json({ levels });
});

levelsRouter.get("/:id", validate("params", levelParamsSchema), async (req, res) => {
  const level = await prisma.level.findUnique({ where: { id: Number(req.params.id) } });
  if (!level) {
    throw new HttpError(404, "Level not found");
  }
  res.json({ level });
});
