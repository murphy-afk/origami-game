import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate.js";
import { requireAuth } from "../middleware/auth.js";
import { prisma } from "../db.js";
import { HttpError } from "../http-error.js";

const saveProgressSchema = z.object({
  levelId: z.number().int().positive(),
  moves: z.number().int().positive().max(1000),
});

export const progressRouter = Router();

progressRouter.use(requireAuth);

progressRouter.get("/", async (req, res) => {
  const progress = await prisma.progress.findMany({
    where: { userId: req.user!.userId },
    orderBy: { levelId: "asc" },
    select: { levelId: true, moves: true, completedAt: true },
  });
  res.json({ progress });
});

progressRouter.post("/", validate("body", saveProgressSchema), async (req, res) => {
  const { levelId, moves } = req.body;

  const level = await prisma.level.findUnique({ where: { id: levelId } });
  if (!level) {
    throw new HttpError(404, "Level not found");
  }

  const userId = req.user!.userId;
  const existing = await prisma.progress.findUnique({
    where: { userId_levelId: { userId, levelId } },
  });

  if (!existing) {
    const created = await prisma.progress.create({ data: { userId, levelId, moves } });
    res.status(201).json({ progress: created });
    return;
  }

  if (moves < existing.moves) {
    const updated = await prisma.progress.update({
      where: { userId_levelId: { userId, levelId } },
      data: { moves, completedAt: new Date() },
    });
    res.json({ progress: updated });
    return;
  }

  res.json({ progress: existing });
});
