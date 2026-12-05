import type { Vec3 } from "./types";

export function rotateAroundAxis(
  point: Vec3,
  axisPoint: Vec3,
  axisDirection: Vec3,
  angle: number,
): Vec3 {
  const length = Math.hypot(axisDirection.x, axisDirection.y, axisDirection.z);
  if (length === 0) {
    throw new Error("Axis direction must be non-zero");
  }

  const k = {
    x: axisDirection.x / length,
    y: axisDirection.y / length,
    z: axisDirection.z / length,
  };
  const v = {
    x: point.x - axisPoint.x,
    y: point.y - axisPoint.y,
    z: point.z - axisPoint.z,
  };

  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const cross = {
    x: k.y * v.z - k.z * v.y,
    y: k.z * v.x - k.x * v.z,
    z: k.x * v.y - k.y * v.x,
  };
  const dot = k.x * v.x + k.y * v.y + k.z * v.z;

  return {
    x: axisPoint.x + v.x * cos + cross.x * sin + k.x * dot * (1 - cos),
    y: axisPoint.y + v.y * cos + cross.y * sin + k.y * dot * (1 - cos),
    z: axisPoint.z + v.z * cos + cross.z * sin + k.z * dot * (1 - cos),
  };
}
