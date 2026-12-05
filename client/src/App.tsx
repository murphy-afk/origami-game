import "./App.css";
import { Scene } from "./three/Scene";

function App() {
  return (
    <main className="app">
      <h1>Origami</h1>
      <div className="scene-frame">
        <Scene />
      </div>
      <p>The game is under construction.</p>
    </main>
  );
}

export default App;
