import { describe, expect, it } from "vitest";
import { reflectPoint } from "./geometry";
import { rotateAroundAxis } from "./rotation3d";
import type { Crease } from "./types";

const verticalMidline: Crease = {
  a: { x: 0.5, y: 0 },
  b: { x: 0.5, y: 1 },
};

describe("rotateAroundAxis", () => {
  it("is the identity at angle zero", () => {
    const rotated = rotateAroundAxis(
      { x: 1, y: 2, z: 3 },
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
      0,
    );
    expect(rotated.x).toBeCloseTo(1, 10);
    expect(rotated.y).toBeCloseTo(2, 10);
    expect(rotated.z).toBeCloseTo(3, 10);
  });

  it("lands on the 2D reflection after a half turn around a crease", () => {
    const point = { x: 1, y: 0.3, z: 0 };
    const axisPoint = { x: verticalMidline.a.x, y: verticalMidline.a.y, z: 0 };
    const axisDirection = { x: 0, y: 1, z: 0 };

    const rotated = rotateAroundAxis(point, axisPoint, axisDirection, Math.PI);
    const reflected = reflectPoint(verticalMidline, point);

    expect(rotated.x).toBeCloseTo(reflected.x, 10);
    expect(rotated.y).toBeCloseTo(reflected.y, 10);
    expect(rotated.z).toBeCloseTo(0, 10);
  });

  it("lifts off the plane at a quarter turn", () => {
    const rotated = rotateAroundAxis(
      { x: 1, y: 0, z: 0 },
      { x: 0.5, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      Math.PI / 2,
    );
    expect(rotated.z).toBeCloseTo(-0.5, 10);
  });

  it("normalizes non-unit axis directions", () => {
    const unit = rotateAroundAxis(
      { x: 1, y: 0, z: 0 },
      { x: 0.5, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      Math.PI / 3,
    );
    const stretched = rotateAroundAxis(
      { x: 1, y: 0, z: 0 },
      { x: 0.5, y: 0, z: 0 },
      { x: 0, y: 4, z: 0 },
      Math.PI / 3,
    );
    expect(stretched.x).toBeCloseTo(unit.x, 10);
    expect(stretched.y).toBeCloseTo(unit.y, 10);
    expect(stretched.z).toBeCloseTo(unit.z, 10);
  });

  it("rejects a zero-length axis", () => {
    expect(() =>
      rotateAroundAxis({ x: 1, y: 1, z: 1 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, 1),
    ).toThrow();
  });
});
