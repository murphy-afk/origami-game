import { describe, expect, it } from "vitest";
import { creaseDirection, reflectPoint, signedDistance } from "./geometry";
import { applyFold, createSquare, sheetEdges } from "./sheet";
import type { Crease } from "./types";

const verticalMidline: Crease = {
  a: { x: 0.5, y: 0 },
  b: { x: 0.5, y: 1 },
};

const diagonal: Crease = {
  a: { x: 0, y: 0 },
  b: { x: 1, y: 1 },
};

describe("signedDistance", () => {
  it("is positive on one side of the crease and negative on the other", () => {
    expect(signedDistance(verticalMidline, { x: 1, y: 0 })).toBeCloseTo(0.5, 10);
    expect(signedDistance(verticalMidline, { x: 0, y: 0 })).toBeCloseTo(-0.5, 10);
  });

  it("is zero for points on the crease", () => {
    expect(signedDistance(verticalMidline, { x: 0.5, y: 0.37 })).toBeCloseTo(0, 10);
  });
});

describe("reflectPoint", () => {
  it("mirrors a point across a vertical crease", () => {
    expect(reflectPoint(verticalMidline, { x: 1, y: 0.25 })).toEqual({ x: 0, y: 0.25 });
  });

  it("mirrors a point across a diagonal crease", () => {
    const reflected = reflectPoint(diagonal, { x: 1, y: 0 });
    expect(reflected.x).toBeCloseTo(0, 10);
    expect(reflected.y).toBeCloseTo(1, 10);
  });

  it("keeps points that sit on the crease in place", () => {
    expect(reflectPoint(verticalMidline, { x: 0.5, y: 0.8 })).toEqual({ x: 0.5, y: 0.8 });
  });

  it("preserves the distance to the crease", () => {
    const point = { x: 0.9, y: 0.15 };
    const before = Math.abs(signedDistance(verticalMidline, point));
    const after = Math.abs(signedDistance(verticalMidline, reflectPoint(verticalMidline, point)));
    expect(after).toBeCloseTo(before, 10);
  });
});

describe("creaseDirection", () => {
  it("returns a unit vector", () => {
    const direction = creaseDirection(diagonal);
    expect(Math.hypot(direction.x, direction.y)).toBeCloseTo(1, 10);
  });

  it("rejects a crease whose two points are identical", () => {
    const degenerate: Crease = { a: { x: 1, y: 1 }, b: { x: 1, y: 1 } };
    expect(() => creaseDirection(degenerate)).toThrow();
  });
});

describe("applyFold", () => {
  it("folds a square in half along its vertical midline", () => {
    const square = createSquare(1);
    const folded = applyFold(square, verticalMidline, "positive");

    expect(folded.vertices).toEqual([
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 1 },
      { x: 0, y: 1 },
    ]);

    for (const vertex of folded.vertices) {
      expect(vertex.x).toBeLessThanOrEqual(0.5 + 1e-9);
    }
  });

  it("folds the opposite side when asked", () => {
    const square = createSquare(1);
    const folded = applyFold(square, verticalMidline, "negative");

    expect(folded.vertices).toEqual([
      { x: 1, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 1, y: 1 },
    ]);
  });

  it("leaves the face structure untouched", () => {
    const square = createSquare(2);
    const folded = applyFold(square, verticalMidline, "positive");

    expect(folded.faces).toEqual(square.faces);
    expect(folded.faces).toHaveLength(1);
  });

  it("does not mutate the input sheet", () => {
    const square = createSquare(1);
    const before = structuredClone(square);
    applyFold(square, verticalMidline, "positive");

    expect(square).toEqual(before);
  });
});

describe("sheetEdges", () => {
  it("derives the four boundary edges of a square without duplicates", () => {
    const edges = sheetEdges(createSquare(1));

    expect(edges).toHaveLength(4);
    expect(edges).toContainEqual({ a: 0, b: 1 });
    expect(edges).toContainEqual({ a: 1, b: 2 });
    expect(edges).toContainEqual({ a: 2, b: 3 });
    expect(edges).toContainEqual({ a: 3, b: 0 });
  });

  it("keeps the same edge set after a fold", () => {
    const square = createSquare(1);
    const folded = applyFold(square, verticalMidline, "positive");

    expect(sheetEdges(folded)).toEqual(sheetEdges(square));
  });
});
