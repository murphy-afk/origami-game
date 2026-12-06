import { useEffect, useState } from "react";
import "./App.css";
import { Scene } from "./three/Scene";
import { matchesTarget } from "./fold/target";
import type { Sheet } from "./fold/types";
import { apiRequest, clearSession, getToken, getUsername } from "./api/client";
import type { Level, LevelSummary, ProgressEntry } from "./api/types";
import { LoginForm } from "./components/LoginForm";
import { ProgressScreen } from "./components/ProgressScreen";

type Status = "idle" | "folding" | "solved";
type View = "game" | "progress";

function App() {
  const [level, setLevel] = useState<Level | null>(null);
  const [levels, setLevels] = useState<LevelSummary[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [foldsUsed, setFoldsUsed] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [view, setView] = useState<View>("game");
  const [username, setUsername] = useState<string | null>(() => getUsername());
  const [progress, setProgress] = useState<ProgressEntry[]>([]);

  useEffect(() => {
    apiRequest<{ levels: LevelSummary[] }>("/api/levels")
      .then((data) => {
        setLevels(data.levels);
        if (data.levels.length === 0) {
          return null;
        }
        return apiRequest<{ level: Level }>(`/api/levels/${data.levels[0].id}`);
      })
      .then((data) => {
        if (data) {
          setLevel(data.level);
        }
      })
      .catch(() => undefined);
  }, []);

  function refreshProgress() {
    if (!getToken()) {
      setProgress([]);
      return;
    }
    apiRequest<{ progress: ProgressEntry[] }>("/api/progress")
      .then((data) => setProgress(data.progress))
      .catch(() => setProgress([]));
  }

  useEffect(() => {
    if (getToken()) {
      refreshProgress();
    }
  }, []);

  function handleLogin(name: string) {
    setUsername(name);
    refreshProgress();
  }

  function handleLogout() {
    clearSession();
    setUsername(null);
    setProgress([]);
    setView("game");
  }

  function handleFoldingStart() {
    setStatus("folding");
  }

  function handleFoldingEnd(sheet: Sheet) {
    const totalFolds = foldsUsed + 1;
    setFoldsUsed(totalFolds);

    if (level && matchesTarget(sheet, level.targetShape)) {
      setStatus("solved");
      if (getToken()) {
        apiRequest("/api/progress", {
          method: "POST",
          body: { levelId: level.id, moves: totalFolds },
        })
          .then(() => refreshProgress())
          .catch(() => undefined);
      }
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
      <nav className="view-tabs">
        <button
          type="button"
          className={view === "game" ? "tab active" : "tab"}
          onClick={() => setView("game")}
        >
          Game
        </button>
        <button
          type="button"
          className={view === "progress" ? "tab active" : "tab"}
          onClick={() => setView("progress")}
        >
          Progress
        </button>
      </nav>

      {view === "game" && (
        <>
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
        </>
      )}

      {view === "progress" &&
        (username ? (
          <ProgressScreen
            levels={levels}
            progress={progress}
            username={username}
            onLogout={handleLogout}
          />
        ) : (
          <LoginForm onLogin={handleLogin} />
        ))}
    </main>
  );
}

export default App;
