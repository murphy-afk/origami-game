import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate.js";
import { requireAuth } from "../middleware/auth.js";
import { prisma } from "../db.js";
import { HttpError } from "../http-error.js";
import * as authService from "../services/auth.js";

const registerSchema = z.object({
  username: z.string().min(3).max(32),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  username: z.string().min(1).max(32),
  password: z.string().min(1).max(128),
});

export const authRouter = Router();

authRouter.post("/register", validate("body", registerSchema), async (req, res) => {
  const user = await authService.register(req.body.username, req.body.password);
  const token = await authService.createToken(user);
  res.status(201).json({ token, user });
});

authRouter.post("/login", validate("body", loginSchema), async (req, res) => {
  const user = await authService.login(req.body.username, req.body.password);
  const token = await authService.createToken(user);
  res.json({ token, user });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: { id: true, username: true, createdAt: true },
  });
  if (!user) {
    throw new HttpError(401, "User no longer exists");
  }
  res.json({ user });
});
