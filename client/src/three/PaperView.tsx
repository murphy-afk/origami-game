import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Line,
  LineBasicMaterial,
  Vector3,
} from "three";
import { creaseDivides, creaseFromDrag } from "../fold/gesture";
import { creaseDirection, signedDistance } from "../fold/geometry";
import { rotateAroundAxis } from "../fold/rotation3d";
import { applyFold, createSquare } from "../fold/sheet";
import type { Crease, FoldSide, Sheet, Vec2 } from "../fold/types";

const INITIAL_SIZE = 1;
const FOLD_DURATION = 0.5;
const DRAG_THRESHOLD = 0.08;
const ON_CREASE_EPSILON = 1e-9;
const PREVIEW_REACH = 10;

type DragState = { start: Vec2; current: Vec2 };
type AnimationState = { preFold: Sheet; crease: Crease; side: FoldSide; elapsed: number };

function buildGeometry(sheet: Sheet): { geometry: BufferGeometry; slots: number[] } {
  const positions: number[] = [];
  const slots: number[] = [];

  for (const face of sheet.faces) {
    for (let i = 1; i < face.length - 1; i++) {
      for (const index of [face[0], face[i], face[i + 1]]) {
        const vertex = sheet.vertices[index];
        positions.push(vertex.x, vertex.y, 0);
        slots.push(index);
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return { geometry, slots };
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

  const { geometry, slots } = useMemo(() => buildGeometry(sheet), [sheet]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  const previewLine = useMemo(() => {
    const lineGeometry = new BufferGeometry();
    lineGeometry.setAttribute("position", new Float32BufferAttribute(new Float32Array(6), 3));
    const material = new LineBasicMaterial({ color: 0xd93a3a });
    const line = new Line(lineGeometry, material);
    line.visible = false;
    line.renderOrder = 1;
    return line;
  }, []);

  function updatePreviewLine(crease: Crease | null) {
    const attribute = previewLine.geometry.getAttribute("position");
    if (!crease) {
      previewLine.visible = false;
      return;
    }
    const direction = creaseDirection(crease);
    attribute.setXYZ(
      0,
      crease.a.x - direction.x * PREVIEW_REACH,
      crease.a.y - direction.y * PREVIEW_REACH,
      0.02,
    );
    attribute.setXYZ(
      1,
      crease.a.x + direction.x * PREVIEW_REACH,
      crease.a.y + direction.y * PREVIEW_REACH,
      0.02,
    );
    attribute.needsUpdate = true;
    previewLine.visible = true;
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
    updatePreviewLine(null);
  }

  function handlePointerMove(event: ThreeEvent<PointerEvent>) {
    const drag = dragRef.current;
    if (!drag || animationRef.current) {
      return;
    }
    drag.current = { x: event.point.x, y: event.point.y };

    const distance = Math.hypot(drag.current.x - drag.start.x, drag.current.y - drag.start.y);
    if (distance < DRAG_THRESHOLD) {
      updatePreviewLine(null);
      return;
    }
    updatePreviewLine(creaseFromDrag(drag.start, drag.current));
  }

  function finishDrag(commit: boolean) {
    const drag = dragRef.current;
    dragRef.current = null;
    updatePreviewLine(null);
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
    updatePreviewLine(null);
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
    const attribute = geometry.getAttribute("position");

    for (let slot = 0; slot < slots.length; slot++) {
      const base = animation.preFold.vertices[slots[slot]];
      const distance = signedDistance(animation.crease, base);
      const isFolded =
        animation.side === "positive"
          ? distance > ON_CREASE_EPSILON
          : distance < -ON_CREASE_EPSILON;

      if (isFolded) {
        const rotated = rotateAroundAxis(
          { x: base.x, y: base.y, z: 0 },
          axisPoint,
          axisDirection,
          angle,
        );
        attribute.setXYZ(slot, rotated.x, rotated.y, rotated.z);
      } else {
        attribute.setXYZ(slot, base.x, base.y, 0);
      }
    }
    attribute.needsUpdate = true;
    geometry.computeVertexNormals();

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
      <mesh geometry={geometry} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove}>
        <meshStandardMaterial color="#fffdf5" roughness={0.85} side={DoubleSide} />
      </mesh>
      <primitive object={previewLine} />
    </group>
  );
}
