import type { TokenPayload } from "../services/auth.js";

export {};

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}
