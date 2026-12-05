import { reflectPoint, signedDistance } from "./geometry";
import type { Crease, FoldSide, Sheet, Vec2 } from "./types";

const ON_CREASE_EPSILON = 1e-9;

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

export function applyFold(sheet: Sheet, crease: Crease, side: FoldSide): Sheet {
  const vertices: Vec2[] = sheet.vertices.map((vertex) => {
    const distance = signedDistance(crease, vertex);
    if (isOnFoldedSide(distance, side)) {
      return reflectPoint(crease, vertex);
    }
    return { x: vertex.x, y: vertex.y };
  });

  return {
    vertices,
    faces: sheet.faces.map((face) => [...face]),
  };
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
