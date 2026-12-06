import type { Vec3 } from "../fold/types";

export type Spherical = {
  theta: number;
  phi: number;
  radius: number;
};

const MIN_PHI = 0.12;
const MAX_PHI = Math.PI - 0.12;
const MIN_RADIUS = 0.7;
const MAX_RADIUS = 10;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function offsetToSpherical(offset: Vec3): Spherical {
  const radius = Math.hypot(offset.x, offset.y, offset.z);
  if (radius === 0) {
    throw new Error("Offset must be non-zero");
  }
  const phi = Math.acos(clamp(offset.y / radius, -1, 1));
  const theta = Math.atan2(offset.x, offset.z);
  return { theta, phi, radius };
}

export function sphericalToPosition(target: Vec3, spherical: Spherical): Vec3 {
  const { theta, phi, radius } = spherical;
  const sinPhi = Math.sin(phi);
  return {
    x: target.x + radius * sinPhi * Math.sin(theta),
    y: target.y + radius * Math.cos(phi),
    z: target.z + radius * sinPhi * Math.cos(theta),
  };
}

export function rotateSpherical(spherical: Spherical, dTheta: number, dPhi: number): Spherical {
  return {
    theta: spherical.theta + dTheta,
    phi: clamp(spherical.phi + dPhi, MIN_PHI, MAX_PHI),
    radius: spherical.radius,
  };
}

export function zoomSpherical(spherical: Spherical, deltaY: number): Spherical {
  return {
    theta: spherical.theta,
    phi: spherical.phi,
    radius: clamp(spherical.radius * (1 + deltaY * 0.0015), MIN_RADIUS, MAX_RADIUS),
  };
}
