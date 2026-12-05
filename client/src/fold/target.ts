import type { Polygon, Sheet, TargetShape } from "./types";

const COORD_PRECISION = 6;
const AREA_EPSILON = 1e-9;

function round(value: number): number {
  const factor = 10 ** COORD_PRECISION;
  const rounded = Math.round(value * factor) / factor;
  return rounded === 0 ? 0 : rounded;
}

function polygonArea(points: Polygon): number {
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    area += x1 * y2 - x2 * y1;
  }
  return Math.abs(area) / 2;
}

export function sheetPolygons(sheet: Sheet): Polygon[] {
  const polygons: Polygon[] = [];

  for (const face of sheet.faces) {
    const points: Polygon = face.map((index) => {
      const vertex = sheet.vertices[index];
      return [vertex.x, vertex.y];
    });
    if (points.length >= 3 && polygonArea(points) > AREA_EPSILON) {
      polygons.push(points);
    }
  }

  return polygons;
}

function canonicalPolygon(points: Polygon): string {
  const rounded: Polygon = points.map(([x, y]) => [round(x), round(y)]);
  const candidates: string[] = [];

  for (const sequence of [rounded, [...rounded].reverse()]) {
    for (let i = 0; i < sequence.length; i++) {
      const rotated = [...sequence.slice(i), ...sequence.slice(0, i)];
      candidates.push(JSON.stringify(rotated));
    }
  }

  candidates.sort();
  return candidates[0];
}

function canonicalSet(polygons: Polygon[]): string[] {
  const keys = polygons.map(canonicalPolygon);
  return [...new Set(keys)].sort();
}

export function matchesTarget(sheet: Sheet, target: TargetShape): boolean {
  const actual = canonicalSet(sheetPolygons(sheet));
  const expected = canonicalSet(target.polygons);

  if (actual.length !== expected.length) {
    return false;
  }
  return actual.every((key, index) => key === expected[index]);
}
