import { Canvas } from "@react-three/fiber";
import { PaperView, type PaperViewProps } from "./PaperView";

export type SceneProps = PaperViewProps;

export function Scene(props: SceneProps) {
  return (
    <Canvas
      camera={{ position: [0.5, 1.3, 2.1], fov: 50 }}
      onCreated={({ camera }) => camera.lookAt(0.5, 0.5, 0)}
    >
      <color attach="background" args={["#f4f1ea"]} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[3, 4, 5]} intensity={1.1} />
      <directionalLight position={[-2, -1, 4]} intensity={0.35} />
      <PaperView {...props} />
    </Canvas>
  );
}
