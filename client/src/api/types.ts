import type { TargetShape } from "../fold/types";

export type LevelSummary = {
  id: number;
  order: number;
  name: string;
  difficulty: number;
  par: number;
};

export type Level = LevelSummary & {
  targetShape: TargetShape;
  allowedFolds: unknown;
};

export type ProgressEntry = {
  levelId: number;
  moves: number;
  completedAt: string;
};

export type AuthResponse = {
  token: string;
  user: { id: number; username: string };
};
