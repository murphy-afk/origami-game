import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import {
  offsetToSpherical,
  rotateSpherical,
  sphericalToPosition,
  zoomSpherical,
  type Spherical,
} from "./orbit";
import { DoubleSide } from "three";

const TARGET = { x: 0.5, y: 0.5, z: 0 };
const ORBIT_SPEED = 0.006;

export function CameraRig() {
  const camera = useThree((state) => state.camera);
  const dragRef = useRef<{ x: number; y: number } | null>(null);

  const spherical: Spherical = useMemo(
    () =>
      offsetToSpherical({
        x: camera.position.x - TARGET.x,
        y: camera.position.y - TARGET.y,
        z: camera.position.z - TARGET.z,
      }),
    [camera],
  );

  useFrame(() => {
    const position = sphericalToPosition(TARGET, spherical);
    camera.position.set(position.x, position.y, position.z);
    camera.lookAt(TARGET.x, TARGET.y, TARGET.z);
  });

  function handlePointerDown(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation();
    dragRef.current = { x: event.clientX, y: event.clientY };
  }

  function handlePointerMove(event: ThreeEvent<PointerEvent>) {
    const drag = dragRef.current;
    if (!drag) {
      return;
    }
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;
    Object.assign(spherical, rotateSpherical(spherical, -dx * ORBIT_SPEED, -dy * ORBIT_SPEED));
  }

  function handleWheel(event: ThreeEvent<WheelEvent>) {
    Object.assign(spherical, zoomSpherical(spherical, event.deltaY));
  }

  useEffect(() => {
    const handleUp = () => {
      dragRef.current = null;
    };
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
    return () => {
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
    };
  }, []);

  return (
    <mesh
      position={[0.5, 0.5, -0.05]}
      receiveShadow
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onWheel={handleWheel}>
      <planeGeometry args={[200, 200]} />
      <shadowMaterial opacity={0.15} side={DoubleSide} />
    </mesh>
  );
}
