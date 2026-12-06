import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Vector3,
} from "three";
import { creaseDivides, creaseFromDrag } from "../fold/gesture";
import { creaseDirection, signedDistance } from "../fold/geometry";
import { rotateAroundAxis } from "../fold/rotation3d";
import { applyFold, createSquare, sheetEdges } from "../fold/sheet";
import type { Crease, FoldSide, Sheet, Vec2 } from "../fold/types";

const INITIAL_SIZE = 1;
const FOLD_DURATION = 0.5;
const DRAG_THRESHOLD = 0.08;
const ON_CREASE_EPSILON = 1e-9;
const PREVIEW_REACH = 10;
const PREVIEW_WIDTH = 0.016;
const EDGE_HEIGHT = 0.004;

type DragState = { start: Vec2; current: Vec2 };
type AnimationState = { preFold: Sheet; crease: Crease; side: FoldSide; elapsed: number };

type BuiltSheet = {
  geometry: BufferGeometry;
  meshSlots: number[];
  edgeGeometry: BufferGeometry;
  edgeSlots: number[];
};

function buildSheet(sheet: Sheet): BuiltSheet {
  const positions: number[] = [];
  const meshSlots: number[] = [];

  for (const face of sheet.faces) {
    for (let i = 1; i < face.length - 1; i++) {
      for (const index of [face[0], face[i], face[i + 1]]) {
        const vertex = sheet.vertices[index];
        positions.push(vertex.x, vertex.y, 0);
        meshSlots.push(index);
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();

  const edgePositions: number[] = [];
  const edgeSlots: number[] = [];
  for (const edge of sheetEdges(sheet)) {
    for (const index of [edge.a, edge.b]) {
      const vertex = sheet.vertices[index];
      edgePositions.push(vertex.x, vertex.y, EDGE_HEIGHT);
      edgeSlots.push(index);
    }
  }
  const edgeGeometry = new BufferGeometry();
  edgeGeometry.setAttribute("position", new Float32BufferAttribute(edgePositions, 3));

  return { geometry, meshSlots, edgeGeometry, edgeSlots };
}

export type PaperViewProps = {
  locked: boolean;
  resetKey: number;
  onFoldingStart: () => void;
  onFoldingEnd: (sheet: Sheet) => void;
};

export function PaperView({ locked, resetKey, onFoldingStart, onFoldingEnd }: PaperViewProps) {
  const [sheet, setSheet] = useState<Sheet>(() => createSquare(INITIAL_SIZE));

  const sheetRef = useRef(sheet);
  sheetRef.current = sheet;
  const dragRef = useRef<DragState | null>(null);
  const animationRef = useRef<AnimationState | null>(null);
  const callbacksRef = useRef({ onFoldingStart, onFoldingEnd });
  callbacksRef.current = { onFoldingStart, onFoldingEnd };
  const lastResetKey = useRef(resetKey);

  const built = useMemo(() => buildSheet(sheet), [sheet]);
  const { geometry, meshSlots, edgeGeometry, edgeSlots } = built;

  useEffect(
    () => () => {
      geometry.dispose();
      edgeGeometry.dispose();
    },
    [geometry, edgeGeometry],
  );

  const previewStrip = useMemo(() => {
    const stripGeometry = new PlaneGeometry(1, 1);
    const stripMaterial = new MeshBasicMaterial({
      color: 0xd93a3a,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const strip = new Mesh(stripGeometry, stripMaterial);
    strip.visible = false;
    strip.renderOrder = 2;
    return strip;
  }, []);

  useEffect(
    () => () => {
      previewStrip.geometry.dispose();
      (previewStrip.material as MeshBasicMaterial).dispose();
    },
    [previewStrip],
  );

  const edgeLines = useMemo(() => {
    const material = new LineBasicMaterial({
      color: 0x6b675c,
      transparent: true,
      opacity: 0.55,
    });
    return new LineSegments(edgeGeometry, material);
  }, [edgeGeometry]);

  useEffect(
    () => () => {
      (edgeLines.material as LineBasicMaterial).dispose();
    },
    [edgeLines],
  );

  function updatePreview(crease: Crease | null) {
    if (!crease) {
      previewStrip.visible = false;
      return;
    }
    const direction = creaseDirection(crease);
    const centerX = (crease.a.x + crease.b.x) / 2;
    const centerY = (crease.a.y + crease.b.y) / 2;
    previewStrip.position.set(centerX, centerY, 0.02);
    previewStrip.rotation.z = Math.atan2(direction.y, direction.x);
    previewStrip.scale.set(PREVIEW_REACH * 2, PREVIEW_WIDTH, 1);
    previewStrip.visible = true;
  }

  function handlePointerDown(event: ThreeEvent<PointerEvent>) {
    if (animationRef.current || locked) {
      return;
    }
    event.stopPropagation();
    dragRef.current = {
      start: { x: event.point.x, y: event.point.y },
      current: { x: event.point.x, y: event.point.y },
    };
    updatePreview(null);
  }

  function handlePointerMove(event: ThreeEvent<PointerEvent>) {
    const drag = dragRef.current;
    if (!drag || animationRef.current) {
      return;
    }
    drag.current = { x: event.point.x, y: event.point.y };

    const distance = Math.hypot(drag.current.x - drag.start.x, drag.current.y - drag.start.y);
    if (distance < DRAG_THRESHOLD) {
      updatePreview(null);
      return;
    }
    updatePreview(creaseFromDrag(drag.start, drag.current));
  }

  function finishDrag(commit: boolean) {
    const drag = dragRef.current;
    dragRef.current = null;
    updatePreview(null);
    if (!commit || !drag || animationRef.current) {
      return;
    }

    const distance = Math.hypot(drag.current.x - drag.start.x, drag.current.y - drag.start.y);
    if (distance < DRAG_THRESHOLD) {
      return;
    }

    const crease = creaseFromDrag(drag.start, drag.current);
    if (!creaseDivides(sheetRef.current.vertices, crease)) {
      return;
    }

    const side: FoldSide = signedDistance(crease, drag.start) > 0 ? "positive" : "negative";
    animationRef.current = { preFold: sheetRef.current, crease, side, elapsed: 0 };
    callbacksRef.current.onFoldingStart();
  }

  useEffect(() => {
    if (lastResetKey.current === resetKey) {
      return;
    }
    lastResetKey.current = resetKey;
    dragRef.current = null;
    animationRef.current = null;
    updatePreview(null);
    setSheet(createSquare(INITIAL_SIZE));
  }, [resetKey]);

  useEffect(() => {
    const handleUp = () => finishDrag(true);
    const handleCancel = () => finishDrag(false);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleCancel);
    return () => {
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleCancel);
    };
  }, []);

  useFrame((_state, delta) => {
    const animation = animationRef.current;
    if (!animation) {
      return;
    }

    animation.elapsed += delta;
    const progress = Math.min(1, animation.elapsed / FOLD_DURATION);
    const eased =
      progress < 0.5
        ? 4 * progress * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;
    const angle = eased * Math.PI;

    const direction = creaseDirection(animation.crease);
    const axisPoint = new Vector3(animation.crease.a.x, animation.crease.a.y, 0);
    const axisDirection = new Vector3(direction.x, direction.y, 0);

    const animated = animation.preFold.vertices.map((vertex) => {
      const distance = signedDistance(animation.crease, vertex);
      const isFolded =
        animation.side === "positive"
          ? distance > ON_CREASE_EPSILON
          : distance < -ON_CREASE_EPSILON;
      if (isFolded) {
        return rotateAroundAxis({ x: vertex.x, y: vertex.y, z: 0 }, axisPoint, axisDirection, angle);
      }
      return { x: vertex.x, y: vertex.y, z: 0 };
    });

    const meshAttribute = geometry.getAttribute("position");
    for (let slot = 0; slot < meshSlots.length; slot++) {
      const vertex = animated[meshSlots[slot]];
      meshAttribute.setXYZ(slot, vertex.x, vertex.y, vertex.z);
    }
    meshAttribute.needsUpdate = true;
    geometry.computeVertexNormals();

    const edgeAttribute = edgeGeometry.getAttribute("position");
    for (let slot = 0; slot < edgeSlots.length; slot++) {
      const vertex = animated[edgeSlots[slot]];
      edgeAttribute.setXYZ(slot, vertex.x, vertex.y, vertex.z + EDGE_HEIGHT);
    }
    edgeAttribute.needsUpdate = true;

    if (progress >= 1) {
      const finished = animation;
      animationRef.current = null;
      const next = applyFold(finished.preFold, finished.crease, finished.side);
      setSheet(next);
      callbacksRef.current.onFoldingEnd(next);
    }
  });

  return (
    <group>
      <mesh position={[0.5, 0.5, -0.05]} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <shadowMaterial opacity={0.15} />
      </mesh>
      <mesh
        geometry={geometry}
        castShadow
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
      >
        <meshStandardMaterial color="#fffdf5" roughness={0.85} side={DoubleSide} />
      </mesh>
      <primitive object={edgeLines} />
      <primitive object={previewStrip} />
    </group>
  );
}
