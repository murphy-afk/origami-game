import { describe, expect, it } from "vitest";
import { creaseFromDrag } from "./gesture";
import { applyFold, createSquare } from "./sheet";
import { matchesTarget, sheetPolygons } from "./target";
import type { Crease, TargetShape } from "./types";

const verticalMidline: Crease = {
  a: { x: 0.5, y: 0 },
  b: { x: 0.5, y: 1 },
};

const leftHalf: TargetShape = {
  polygons: [
    [
      [0, 0],
      [0.5, 0],
      [0.5, 1],
      [0, 1],
    ],
  ],
};

describe("matchesTarget", () => {
  it("does not match the unfolded square", () => {
    expect(matchesTarget(createSquare(1), leftHalf)).toBe(false);
  });

  it("matches after folding the right half over the left", () => {
    const folded = applyFold(createSquare(1), verticalMidline, "positive");

    expect(matchesTarget(folded, leftHalf)).toBe(true);
  });

  it("does not match the mirrored outcome", () => {
    const folded = applyFold(createSquare(1), verticalMidline, "negative");

    expect(matchesTarget(folded, leftHalf)).toBe(false);
  });

  it("ignores layers: two stacked faces count as one polygon", () => {
    const layered = applyFold(createSquare(1), verticalMidline, "positive");
    const targetWithDuplicate: TargetShape = {
      polygons: [...leftHalf.polygons, [...leftHalf.polygons[0]].map(([x, y]) => [x, y])],
    };

    expect(sheetPolygons(layered)).toHaveLength(2);
    expect(matchesTarget(layered, targetWithDuplicate)).toBe(true);
  });

  it("ignores vertex order and winding direction", () => {
    const reversed: TargetShape = {
      polygons: [
        [
          [0, 1],
          [0.5, 1],
          [0.5, 0],
          [0, 0],
        ],
      ],
    };
    const folded = applyFold(createSquare(1), verticalMidline, "positive");

    expect(matchesTarget(folded, reversed)).toBe(true);
  });

  it("tolerates floating point noise in the target", () => {
    const noisy: TargetShape = {
      polygons: [
        [
          [0, 0],
          [0.5000004, 0],
          [0.5000004, 1],
          [0, 1],
        ],
      ],
    };
    const folded = applyFold(createSquare(1), verticalMidline, "positive");

    expect(matchesTarget(folded, noisy)).toBe(true);
  });

  it("matches after a realistic imprecise drag gesture", () => {
    const crease = creaseFromDrag({ x: 0.8523, y: 0.617 }, { x: 0.1467, y: 0.617 });
    const folded = applyFold(createSquare(1), crease, "positive");

    expect(matchesTarget(folded, leftHalf)).toBe(true);
  });
});
