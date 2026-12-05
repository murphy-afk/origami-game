import { useEffect, useState } from "react";
import "./App.css";
import { Scene } from "./three/Scene";
import { matchesTarget } from "./fold/target";
import type { Sheet, TargetShape } from "./fold/types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

type Level = {
  id: number;
  name: string;
  par: number;
  targetShape: TargetShape;
};

type Status = "idle" | "folding" | "solved";

function App() {
  const [level, setLevel] = useState<Level | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [foldsUsed, setFoldsUsed] = useState(0);
  const [resetKey, setResetKey] = useState(0);

  useEffect(() => {
    fetch(`${API_URL}/api/levels`)
      .then((response) => response.json())
      .then((data: { levels: { id: number }[] }) => {
        if (data.levels.length === 0) {
          return null;
        }
        return fetch(`${API_URL}/api/levels/${data.levels[0].id}`).then((response) =>
          response.json(),
        );
      })
      .then((data: { level: Level } | null) => {
        if (data) {
          setLevel(data.level);
        }
      })
      .catch(() => undefined);
  }, []);

  function handleFoldingStart() {
    setStatus("folding");
  }

  function handleFoldingEnd(sheet: Sheet) {
    setFoldsUsed((count) => count + 1);
    if (level && matchesTarget(sheet, level.targetShape)) {
      setStatus("solved");
    } else {
      setStatus("idle");
    }
  }

  function resetLevel() {
    setStatus("idle");
    setFoldsUsed(0);
    setResetKey((key) => key + 1);
  }

  return (
    <main className="app">
      <h1>Origami</h1>
      <div className="scene-frame">
        <Scene
          locked={status === "solved"}
          resetKey={resetKey}
          onFoldingStart={handleFoldingStart}
          onFoldingEnd={handleFoldingEnd}
        />
      </div>
      <p>{level ? `Level: ${level.name}` : "The game is under construction."}</p>

      {status === "solved" && level && (
        <div className="win-banner" role="status">
          <strong>Solved!</strong>
          <span>
            {foldsUsed} {foldsUsed === 1 ? "fold" : "folds"} (par {level.par})
          </span>
          <button type="button" onClick={resetLevel}>
            Play again
          </button>
        </div>
      )}

      {status !== "solved" && foldsUsed > 0 && (
        <button type="button" className="reset-button" onClick={resetLevel}>
          Reset level
        </button>
      )}
    </main>
  );
}

export default App;
