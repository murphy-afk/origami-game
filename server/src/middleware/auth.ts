import type { Request, Response, NextFunction } from "express";
import { verifyToken } from "../services/auth.js";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing bearer token" });
    return;
  }
  verifyToken(header.slice("Bearer ".length))
    .then((payload) => {
      req.user = payload;
      next();
    })
    .catch(next);
}
