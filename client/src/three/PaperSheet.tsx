import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { DoubleSide, type Mesh } from "three";

export function PaperSheet() {
  const meshRef = useRef<Mesh>(null);

  useFrame((_state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.5;
    }
  });

  return (
    <mesh ref={meshRef}>
      <planeGeometry args={[2, 2]} />
      <meshStandardMaterial color="#fffdf5" roughness={0.9} side={DoubleSide} />
    </mesh>
  );
}
