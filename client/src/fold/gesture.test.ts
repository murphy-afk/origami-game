import { describe, expect, it } from "vitest";
import { creaseDirection, sameCreaseLine, signedDistance } from "./geometry";
import { creaseDivides, creaseFromDrag } from "./gesture";
import { createSquare } from "./sheet";

describe("creaseFromDrag", () => {
  it("draws the crease through the drag midpoint", () => {
    const crease = creaseFromDrag({ x: 1, y: 1 }, { x: 0, y: 0 });
    const midpoint = { x: 0.5, y: 0.5 };

    expect(signedDistance(crease, midpoint)).toBeCloseTo(0, 10);
  });

  it("splits the start and end points onto opposite sides", () => {
    const start = { x: 1.4, y: 1.2 };
    const end = { x: 0.6, y: 0.9 };
    const crease = creaseFromDrag(start, end);

    const startDistance = signedDistance(crease, start);
    const endDistance = signedDistance(crease, end);
    expect(startDistance * endDistance).toBeLessThan(0);
    expect(Math.abs(startDistance)).toBeCloseTo(Math.abs(endDistance), 10);
  });

  it("is perpendicular to the drag direction", () => {
    const start = { x: 1.3, y: 0.4 };
    const end = { x: 0.7, y: 1.1 };
    const crease = creaseFromDrag(start, end);
    const creaseDir = creaseDirection(crease);
    const dragDir = { x: end.x - start.x, y: end.y - start.y };

    const dot = creaseDir.x * dragDir.x + creaseDir.y * dragDir.y;
    expect(dot).toBeCloseTo(0, 10);
  });

  it("rejects a zero-length drag", () => {
    expect(() => creaseFromDrag({ x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 })).toThrow();
  });

  it("snaps imprecise midpoints onto the grid", () => {
    const crease = creaseFromDrag({ x: 0.8523, y: 0.617 }, { x: 0.1467, y: 0.617 });

    expect(signedDistance(crease, { x: 0.5, y: 0.62 })).toBeCloseTo(0, 10);
  });
});

describe("creaseDivides", () => {
  it("is true when the crease cuts through the vertices' span", () => {
    const square = createSquare(1);
    const crease = creaseFromDrag({ x: 1, y: 1 }, { x: 0, y: 0 });

    expect(creaseDivides(square.vertices, crease)).toBe(true);
  });

  it("is false when every vertex sits on one side", () => {
    const square = createSquare(1);
    const crease = { a: { x: 2, y: 0 }, b: { x: 2, y: 1 } };

    expect(creaseDivides(square.vertices, crease)).toBe(false);
  });
});

describe("sameCreaseLine", () => {
  const vertical: { a: { x: number; y: number }; b: { x: number; y: number } } = {
    a: { x: 0.5, y: 0 },
    b: { x: 0.5, y: 1 },
  };

  it("matches the same line described by different points", () => {
    const other = { a: { x: 0.5, y: -3 }, b: { x: 0.5, y: 7 } };
    expect(sameCreaseLine(vertical, other)).toBe(true);
  });

  it("matches regardless of direction", () => {
    const reversed = { a: { x: 0.5, y: 1 }, b: { x: 0.5, y: 0 } };
    expect(sameCreaseLine(vertical, reversed)).toBe(true);
  });

  it("rejects a parallel line even when close", () => {
    const offset = { a: { x: 0.6, y: 0 }, b: { x: 0.6, y: 1 } };
    expect(sameCreaseLine(vertical, offset)).toBe(false);
  });

  it("tolerates small angle errors on diagonal creases", () => {
    const diagonal = { a: { x: 0, y: 0 }, b: { x: 1, y: 1 } };
    const slightlyOff = { a: { x: 0, y: 0 }, b: { x: 1, y: 1.05 } };
    expect(sameCreaseLine(diagonal, slightlyOff)).toBe(true);
  });

  it("rejects a clearly wrong diagonal", () => {
    const diagonal = { a: { x: 0, y: 0 }, b: { x: 1, y: 1 } };
    const otherDiagonal = { a: { x: 0, y: 1 }, b: { x: 1, y: 0 } };
    expect(sameCreaseLine(diagonal, otherDiagonal)).toBe(false);
  });
});
