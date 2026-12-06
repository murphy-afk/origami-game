import type { Crease, FoldSide, TargetShape } from "../fold/types";

export type LevelSummary = {
  id: number;
  order: number;
  name: string;
  difficulty: number;
  par: number;
};

export type Step = {
  text: string;
  crease: Crease;
  side: FoldSide;
};

export type Level = LevelSummary & {
  targetShape: TargetShape;
  allowedFolds: unknown;
  instructions?: Step[] | null;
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
