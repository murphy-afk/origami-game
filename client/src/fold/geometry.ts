import type { Crease, Vec2 } from "./types";

function subtract(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

function dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

export function creaseDirection(crease: Crease): Vec2 {
  const delta = subtract(crease.b, crease.a);
  const length = Math.hypot(delta.x, delta.y);
  if (length === 0) {
    throw new Error("Crease points must be different");
  }
  return { x: delta.x / length, y: delta.y / length };
}

function creaseNormal(crease: Crease): Vec2 {
  const direction = creaseDirection(crease);
  return { x: direction.y, y: -direction.x };
}

export function signedDistance(crease: Crease, point: Vec2): number {
  const normal = creaseNormal(crease);
  return dot(normal, subtract(point, crease.a));
}

export function reflectPoint(crease: Crease, point: Vec2): Vec2 {
  const distance = signedDistance(crease, point);
  const normal = creaseNormal(crease);
  return {
    x: point.x - 2 * distance * normal.x,
    y: point.y - 2 * distance * normal.y,
  };
}

export function sameCreaseLine(a: Crease, b: Crease, tolerance = 0.07): boolean {
  return (
    Math.abs(signedDistance(a, b.a)) <= tolerance &&
    Math.abs(signedDistance(a, b.b)) <= tolerance
  );
}
