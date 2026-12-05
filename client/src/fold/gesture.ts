import { signedDistance } from "./geometry";
import type { Crease, Vec2 } from "./types";

const DIVIDES_EPSILON = 1e-9;

export function creaseFromDrag(start: Vec2, end: Vec2): Crease {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (Math.hypot(dx, dy) === 0) {
    throw new Error("Drag distance must be non-zero");
  }

  const midpoint = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
  return {
    a: { x: midpoint.x - dy, y: midpoint.y + dx },
    b: { x: midpoint.x + dy, y: midpoint.y - dx },
  };
}

export function creaseDivides(vertices: Vec2[], crease: Crease): boolean {
  let hasPositive = false;
  let hasNegative = false;

  for (const vertex of vertices) {
    const distance = signedDistance(crease, vertex);
    if (distance > DIVIDES_EPSILON) {
      hasPositive = true;
    }
    if (distance < -DIVIDES_EPSILON) {
      hasNegative = true;
    }
    if (hasPositive && hasNegative) {
      return true;
    }
  }

  return false;
}
