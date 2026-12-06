import { describe, expect, it } from "vitest";
import { creaseDirection, reflectPoint, signedDistance } from "./geometry";
import { applyFold, createSquare, sheetEdges, sheetEdgesWithLayers, type Edge } from "./sheet";
import type { Crease } from "./types";

const verticalMidline: Crease = {
  a: { x: 0.5, y: 0 },
  b: { x: 0.5, y: 1 },
};

const diagonal: Crease = {
  a: { x: 0, y: 0 },
  b: { x: 1, y: 1 },
};

const creaseMissesSheet: Crease = {
  a: { x: 2, y: 0 },
  b: { x: 2, y: 1 },
};

function hasEdge(edges: Edge[], a: number, b: number): boolean {
  return edges.some((edge) => (edge.a === a && edge.b === b) || (edge.a === b && edge.b === a));
}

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
    const folded = applyFold(createSquare(1), verticalMidline, "positive");

    expect(folded.vertices).toHaveLength(6);
    expect(folded.faces).toHaveLength(2);

    // crease intersections sit exactly on the midline
    expect(folded.vertices[4]).toEqual({ x: 0.5, y: 0 });
    expect(folded.vertices[5]).toEqual({ x: 0.5, y: 1 });
    // right-hand corners mirrored onto the left edge
    expect(folded.vertices[1]).toEqual({ x: 0, y: 0 });
    expect(folded.vertices[2]).toEqual({ x: 0, y: 1 });

    // every vertex ends up in the left half
    for (const vertex of folded.vertices) {
      expect(vertex.x).toBeGreaterThanOrEqual(-1e-9);
      expect(vertex.x).toBeLessThanOrEqual(0.5 + 1e-9);
    }

    // both layers stay inside the left half
    for (const face of folded.faces) {
      const xs = face.map((index) => folded.vertices[index].x);
      expect(Math.max(...xs)).toBeLessThanOrEqual(0.5 + 1e-9);
    }
  });

  it("folds the opposite side when asked", () => {
    const folded = applyFold(createSquare(1), verticalMidline, "negative");

    expect(folded.vertices).toHaveLength(6);
    expect(folded.faces).toHaveLength(2);
    expect(folded.vertices[0]).toEqual({ x: 1, y: 0 });
    expect(folded.vertices[3]).toEqual({ x: 1, y: 1 });

    for (const vertex of folded.vertices) {
      expect(vertex.x).toBeGreaterThanOrEqual(0.5 - 1e-9);
    }
  });

  it("keeps the structure when the crease misses the sheet", () => {
    const square = createSquare(1);
    const folded = applyFold(square, creaseMissesSheet, "positive");

    expect(folded.vertices).toEqual(square.vertices);
    expect(folded.faces).toEqual(square.faces);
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
    expect(hasEdge(edges, 0, 1)).toBe(true);
    expect(hasEdge(edges, 1, 2)).toBe(true);
    expect(hasEdge(edges, 2, 3)).toBe(true);
    expect(hasEdge(edges, 3, 0)).toBe(true);
  });

  it("splits edges that cross the crease and shares the crease edge once", () => {
    const folded = applyFold(createSquare(1), verticalMidline, "positive");
    const edges = sheetEdges(folded);

    expect(hasEdge(edges, 0, 4)).toBe(true);
    expect(hasEdge(edges, 4, 1)).toBe(true);
    expect(hasEdge(edges, 4, 5)).toBe(true);
    expect(hasEdge(edges, 0, 1)).toBe(false);
    expect(hasEdge(edges, 2, 3)).toBe(false);
    expect(edges.filter((edge) => hasEdge([edge], 4, 5))).toHaveLength(1);
  });
});

describe("layer stacking", () => {
  const horizontalMidline: Crease = {
    a: { x: 0, y: 0.5 },
    b: { x: 1, y: 0.5 },
  };

  it("puts the folded piece above the static piece", () => {
    const folded = applyFold(createSquare(1), verticalMidline, "positive");

    expect(folded.layers).toHaveLength(2);
    const [movedLayer, staticLayer] = folded.layers ?? [];
    expect(movedLayer).toBeGreaterThan(staticLayer);
  });

  it("lifts the moved group strictly above every existing layer on a second fold", () => {
    const once = applyFold(createSquare(1), verticalMidline, "positive");
    const twice = applyFold(once, horizontalMidline, "negative");

    expect(twice.faces).toHaveLength(4);
    expect([...(twice.layers ?? [])].sort((a, b) => a - b)).toEqual([0, 1, 2, 3]);
  });

  it("gives a shared crease edge the topmost owning layer", () => {
    const folded = applyFold(createSquare(1), verticalMidline, "positive");
    const creaseEdge = sheetEdgesWithLayers(folded).find(
      (edge) => hasEdge([edge], 4, 5),
    );

    expect(creaseEdge?.layer).toBe(Math.max(...(folded.layers ?? [])));
  });

  it("leaves layerless sheets at layer zero", () => {
    const edges = sheetEdgesWithLayers(createSquare(1));
    expect(edges.every((edge) => edge.layer === 0)).toBe(true);
  });
});
