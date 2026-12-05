import { useEffect, useState } from "react";
import "./App.css";
import { Scene } from "./three/Scene";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

function App() {
  const [levelName, setLevelName] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/api/levels`)
      .then((response) => response.json())
      .then((data: { levels: { name: string }[] }) => {
        if (data.levels.length > 0) {
          setLevelName(data.levels[0].name);
        }
      })
      .catch(() => setLevelName(null));
  }, []);

  return (
    <main className="app">
      <h1>Origami</h1>
      <div className="scene-frame">
        <Scene />
      </div>
      <p>{levelName ? `Level: ${levelName}` : "The game is under construction."}</p>
    </main>
  );
}

export default App;
