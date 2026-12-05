import type { Request, Response, NextFunction } from "express";
import type { ZodType } from "zod";

type RequestSource = "body" | "params" | "query";

export function validate(source: RequestSource, schema: ZodType) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      next(result.error);
      return;
    }
    if (source === "query") {
      res.locals.validatedQuery = result.data;
    } else {
      Object.assign(req[source], result.data);
    }
    next();
  };
}
