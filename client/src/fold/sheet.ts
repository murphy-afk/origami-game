import { reflectPoint, signedDistance } from "./geometry";
import type { Crease, FoldSide, Sheet, Vec2 } from "./types";

const ON_CREASE_EPSILON = 1e-9;

type ClipItem = number | Vec2;

export function createSquare(size = 1): Sheet {
  return {
    vertices: [
      { x: 0, y: 0 },
      { x: size, y: 0 },
      { x: size, y: size },
      { x: 0, y: size },
    ],
    faces: [[0, 1, 2, 3]],
  };
}

function isOnFoldedSide(distance: number, side: FoldSide): boolean {
  if (side === "positive") {
    return distance > ON_CREASE_EPSILON;
  }
  return distance < -ON_CREASE_EPSILON;
}

function clipFace(
  face: number[],
  vertices: Vec2[],
  crease: Crease,
  keep: FoldSide,
): ClipItem[] {
  const keepPoint = (distance: number): boolean =>
    keep === "positive"
      ? distance >= -ON_CREASE_EPSILON
      : distance <= ON_CREASE_EPSILON;

  const result: ClipItem[] = [];
  const count = face.length;

  for (let i = 0; i < count; i++) {
    const currentIndex = face[i];
    const nextIndex = face[(i + 1) % count];
    const current = vertices[currentIndex];
    const next = vertices[nextIndex];
    const currentDistance = signedDistance(crease, current);
    const nextDistance = signedDistance(crease, next);

    if (keepPoint(currentDistance)) {
      result.push(currentIndex);
    }

    const crossesToPositive = currentDistance > ON_CREASE_EPSILON && nextDistance < -ON_CREASE_EPSILON;
    const crossesToNegative = currentDistance < -ON_CREASE_EPSILON && nextDistance > ON_CREASE_EPSILON;
    if (crossesToPositive || crossesToNegative) {
      const t = currentDistance / (currentDistance - nextDistance);
      result.push({
        x: current.x + t * (next.x - current.x),
        y: current.y + t * (next.y - current.y),
      });
    }
  }

  return result;
}

export function applyFold(sheet: Sheet, crease: Crease, side: FoldSide): Sheet {
  const vertices: Vec2[] = sheet.vertices.map((vertex) => ({ x: vertex.x, y: vertex.y }));

  const keyOf = (vertex: Vec2): string => `${vertex.x.toFixed(9)},${vertex.y.toFixed(9)}`;
  const indexByKey = new Map<string, number>();
  vertices.forEach((vertex, index) => {
    if (!indexByKey.has(keyOf(vertex))) {
      indexByKey.set(keyOf(vertex), index);
    }
  });

  const registerPoint = (point: Vec2): number => {
    const key = keyOf(point);
    const existing = indexByKey.get(key);
    if (existing !== undefined) {
      return existing;
    }
    vertices.push({ x: point.x, y: point.y });
    const index = vertices.length - 1;
    indexByKey.set(key, index);
    return index;
  };

  const toIndexFace = (polygon: ClipItem[]): number[] =>
    polygon.map((item) => (typeof item === "number" ? item : registerPoint(item)));

  const faces: number[][] = [];

  for (const face of sheet.faces) {
    const liesOnCrease = face.every((index) => {
      const distance = signedDistance(crease, sheet.vertices[index]);
      return Math.abs(distance) <= ON_CREASE_EPSILON;
    });
    if (liesOnCrease) {
      if (face.length >= 3) {
        faces.push([...face]);
      }
      continue;
    }

    const positive = clipFace(face, sheet.vertices, crease, "positive");
    const negative = clipFace(face, sheet.vertices, crease, "negative");

    if (positive.length >= 3) {
      faces.push(toIndexFace(positive));
    }
    if (negative.length >= 3) {
      faces.push(toIndexFace(negative));
    }
  }

  const foldedVertices = vertices.map((vertex) => {
    const distance = signedDistance(crease, vertex);
    if (isOnFoldedSide(distance, side)) {
      return reflectPoint(crease, vertex);
    }
    return vertex;
  });

  return { vertices: foldedVertices, faces };
}

export type Edge = { a: number; b: number };

export function sheetEdges(sheet: Sheet): Edge[] {
  const seen = new Set<string>();
  const edges: Edge[] = [];

  for (const face of sheet.faces) {
    for (let i = 0; i < face.length; i++) {
      const u = face[i];
      const v = face[(i + 1) % face.length];
      const key = u < v ? `${u}-${v}` : `${v}-${u}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push({ a: u, b: v });
      }
    }
  }

  return edges;
}
