import { describe, expect, it } from "vitest";
import { offsetToSpherical, rotateSpherical, sphericalToPosition, zoomSpherical } from "./orbit";

const target = { x: 0.5, y: 0.5, z: 0 };

describe("offsetToSpherical / sphericalToPosition", () => {
  it("round-trips the camera offset", () => {
    const offset = { x: 0, y: 0.8, z: 2.1 };
    const spherical = offsetToSpherical(offset);
    const position = sphericalToPosition(target, spherical);

    expect(position.x - target.x).toBeCloseTo(offset.x, 10);
    expect(position.y - target.y).toBeCloseTo(offset.y, 10);
    expect(position.z - target.z).toBeCloseTo(offset.z, 10);
  });

  it("round-trips an arbitrary angle", () => {
    const offset = { x: 1.4, y: -0.6, z: -1.1 };
    const spherical = offsetToSpherical(offset);
    const position = sphericalToPosition(target, spherical);

    expect(position.x - target.x).toBeCloseTo(offset.x, 10);
    expect(position.y - target.y).toBeCloseTo(offset.y, 10);
    expect(position.z - target.z).toBeCloseTo(offset.z, 10);
  });

  it("rejects a zero offset", () => {
    expect(() => offsetToSpherical({ x: 0, y: 0, z: 0 })).toThrow();
  });
});

describe("rotateSpherical", () => {
  it("applies deltas and clamps phi", () => {
    const start = { theta: 0, phi: Math.PI / 2, radius: 2 };
    const rotated = rotateSpherical(start, 0.5, -10);

    expect(rotated.theta).toBeCloseTo(0.5, 10);
    expect(rotated.phi).toBeCloseTo(0.12, 10);
    expect(rotated.radius).toBe(2);
  });

  it("clamps phi at the bottom pole", () => {
    const rotated = rotateSpherical({ theta: 1, phi: 1, radius: 3 }, 0, 10);
    expect(rotated.phi).toBeCloseTo(Math.PI - 0.12, 10);
  });

  it("leaves the input unchanged", () => {
    const start = { theta: 0, phi: 1, radius: 2 };
    rotateSpherical(start, 1, 1);
    expect(start).toEqual({ theta: 0, phi: 1, radius: 2 });
  });
});

describe("zoomSpherical", () => {
  it("zooms out on positive deltaY and in on negative", () => {
    const start = { theta: 0, phi: 1, radius: 2 };
    expect(zoomSpherical(start, 100).radius).toBeGreaterThan(2);
    expect(zoomSpherical(start, -100).radius).toBeLessThan(2);
  });

  it("clamps both zoom limits", () => {
    const start = { theta: 0, phi: 1, radius: 2 };
    expect(zoomSpherical(start, 100000).radius).toBe(10);
    expect(zoomSpherical(start, -100000).radius).toBe(0.7);
  });
});
