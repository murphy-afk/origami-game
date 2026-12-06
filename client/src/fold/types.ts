export type Vec2 = {
  x: number;
  y: number;
};

export type Vec3 = {
  x: number;
  y: number;
  z: number;
};

export type Sheet = {
  vertices: Vec2[];
  faces: number[][];
  layers?: number[];
};

export type Crease = {
  a: Vec2;
  b: Vec2;
};

export type FoldSide = "positive" | "negative";

export type Polygon = [number, number][];

export type TargetShape = {
  polygons: Polygon[];
};
