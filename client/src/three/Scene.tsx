import { Canvas } from "@react-three/fiber";
import { CameraRig } from "./CameraRig";
import { PaperView, type PaperViewProps } from "./PaperView";

export type SceneProps = PaperViewProps;

export function Scene(props: SceneProps) {
  return (
    <Canvas
      flat
      shadows
      camera={{ position: [0.5, 1.3, 2.1], fov: 50 }}
      onCreated={(state) => {
        state.camera.lookAt(0.5, 0.5, 0);
      }}>
      <color attach="background" args={["#f4f1ea"]} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[1.5, 2, 5]} intensity={2.3} />
      <directionalLight
        position={[4, 3, 1.2]}
        intensity={0.6}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-2.5}
        shadow-camera-right={2.5}
        shadow-camera-top={2.5}
        shadow-camera-bottom={-2.5}
        shadow-camera-near={0.5}
        shadow-camera-far={15}
        shadow-bias={-0.0005} />
      <directionalLight position={[-2, -1, 3]} intensity={0.5} />
      <CameraRig />
      <PaperView {...props} />
    </Canvas>
  );
}
