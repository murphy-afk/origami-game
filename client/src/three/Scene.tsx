import { Canvas } from "@react-three/fiber";
import { PaperView } from "./PaperView";

export function Scene() {
  return (
    <Canvas
      camera={{ position: [1, 2.6, 4.2], fov: 50 }}
      onCreated={({ camera }) => camera.lookAt(1, 1, 0)}
    >
      <color attach="background" args={["#f4f1ea"]} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[3, 4, 5]} intensity={1.1} />
      <directionalLight position={[-2, -1, 4]} intensity={0.35} />
      <PaperView />
    </Canvas>
  );
}
