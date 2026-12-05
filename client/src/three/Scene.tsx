import { Canvas } from "@react-three/fiber";
import { PaperSheet } from "./PaperSheet";

export function Scene() {
  return (
    <Canvas camera={{ position: [0, 0, 5], fov: 50 }}>
      <color attach="background" args={["#f4f1ea"]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, 4, 5]} intensity={1.2} />
      <PaperSheet />
    </Canvas>
  );
}
