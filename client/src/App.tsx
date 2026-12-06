import { useEffect, useState } from "react";
import "./App.css";
import { Scene } from "./three/Scene";
import type { FoldResult } from "./three/PaperView";
import { matchesTarget } from "./fold/target";
import { sameCreaseLine } from "./fold/geometry";
import { apiRequest, clearSession, getToken, getUsername } from "./api/client";
import type { Level, LevelSummary, ProgressEntry } from "./api/types";
import { ErrorBox } from "./components/ErrorBox";
import { LoginForm } from "./components/LoginForm";
import { ProgressScreen } from "./components/ProgressScreen";

type Status = "idle" | "folding" | "solved";
type View = "game" | "progress";

type Resource<T> = {
  status: "loading" | "ready" | "error";
  data: T | null;
  error: string;
};

function loading<T>(data: T | null = null): Resource<T> {
  return { status: "loading", data, error: "" };
}

function ready<T>(data: T): Resource<T> {
  return { status: "ready", data, error: "" };
}

function failed<T>(error: string, data: T | null = null): Resource<T> {
  return { status: "error", data, error };
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Something went wrong";
}

function App() {
  const [levelsRes, setLevelsRes] = useState<Resource<LevelSummary[]>>(loading<LevelSummary[]>([]));
  const [levelRes, setLevelRes] = useState<Resource<Level>>(loading<Level>());
  const [selectedLevelId, setSelectedLevelId] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [foldsUsed, setFoldsUsed] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [view, setView] = useState<View>("game");
  const [username, setUsername] = useState<string | null>(() => getUsername());
  const [progressRes, setProgressRes] = useState<Resource<ProgressEntry[]>>(ready<ProgressEntry[]>([]));

  const level = levelRes.data;
  const levels = levelsRes.data ?? [];
  const steps = level?.instructions ?? [];
  const currentStep = steps[stepIndex] ?? null;
  const guide =
    status !== "solved" && currentStep ? { crease: currentStep.crease, side: currentStep.side } : null;

  async function loadLevels(): Promise<LevelSummary[]> {
    setLevelsRes(loading<LevelSummary[]>([]));
    try {
      const data = await apiRequest<{ levels: LevelSummary[] }>("/api/levels");
      setLevelsRes(ready(data.levels));
      return data.levels;
    } catch (err) {
      setLevelsRes(failed<LevelSummary[]>(errorMessage(err), []));
      return [];
    }
  }

  async function selectLevel(id: number): Promise<void> {
    setSelectedLevelId(id);
    setLevelRes(loading<Level>());
    try {
      const data = await apiRequest<{ level: Level }>(`/api/levels/${id}`);
      setLevelRes(ready(data.level));
      setStatus("idle");
      setFoldsUsed(0);
      setStepIndex(0);
      setHint(null);
      setResetKey((key) => key + 1);
    } catch (err) {
      setLevelRes(failed<Level>(errorMessage(err)));
    }
  }

  async function retryLevels(): Promise<void> {
    const loaded = await loadLevels();
    if (loaded.length > 0 && selectedLevelId === null) {
      await selectLevel(loaded[0].id);
    }
  }

  async function refreshProgress(): Promise<void> {
    if (!getToken()) {
      setProgressRes(ready<ProgressEntry[]>([]));
      return;
    }
    setProgressRes((prev) => loading(prev.data));
    try {
      const data = await apiRequest<{ progress: ProgressEntry[] }>("/api/progress");
      setProgressRes(ready(data.progress));
    } catch (err) {
      setProgressRes(failed<ProgressEntry[]>(errorMessage(err)));
    }
  }

  useEffect(() => {
    void retryLevels();
    if (getToken()) {
      void refreshProgress();
    }
  }, []);

  function handleLogin(name: string) {
    setUsername(name);
    void refreshProgress();
  }

  function handleLogout() {
    clearSession();
    setUsername(null);
    setProgressRes(ready<ProgressEntry[]>([]));
  }

  function handleFoldingStart() {
    setStatus("folding");
    setHint(null);
  }

  function saveProgress(moves: number) {
    if (!level || !getToken()) {
      return;
    }
    apiRequest("/api/progress", {
      method: "POST",
      body: { levelId: level.id, moves },
    })
      .then(() => refreshProgress())
      .catch(() => undefined);
  }

  function handleFoldingEnd(result: FoldResult) {
    const totalFolds = foldsUsed + 1;
    setFoldsUsed(totalFolds);

    if (steps.length > 0 && stepIndex < steps.length) {
      const step = steps[stepIndex];
      if (sameCreaseLine(result.crease, step.crease)) {
        const nextIndex = stepIndex + 1;
        setStepIndex(nextIndex);
        if (nextIndex >= steps.length) {
          setStatus("solved");
          saveProgress(totalFolds);
        } else {
          setStatus("idle");
        }
      } else {
        setHint("That fold missed the guide — try again");
        setStatus("idle");
        setResetKey((key) => key + 1);
      }
      return;
    }

    if (level && matchesTarget(result.sheet, level.targetShape)) {
      setStatus("solved");
      saveProgress(totalFolds);
    } else {
      setStatus("idle");
    }
  }

  function resetLevel() {
    setStatus("idle");
    setFoldsUsed(0);
    setStepIndex(0);
    setHint(null);
    setResetKey((key) => key + 1);
  }

  return (
    <main className="app">
      <header className="app-header">
        <div className="brand">
          <svg className="brand-mark" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2 L22 20 L12 15 Z" fill="var(--accent)" />
            <path d="M12 2 L2 20 L12 15 Z" fill="var(--accent)" opacity="0.5" />
          </svg>
          <h1>Origami</h1>
        </div>
        <nav className="view-tabs">
          <button
            type="button"
            className={view === "game" ? "tab active" : "tab"}
            onClick={() => setView("game")}>
            Game
          </button>
          <button
            type="button"
            className={view === "progress" ? "tab active" : "tab"}
            onClick={() => setView("progress")}>
            Progress
          </button>
        </nav>
      </header>

      <div className={view === "game" ? "game-view" : "game-view hidden"}>
        {levelsRes.status === "loading" && <p className="loading">Loading levels…</p>}
        {levelsRes.status === "error" && (
          <ErrorBox message={levelsRes.error} onRetry={() => void retryLevels()} />
        )}
        {levelsRes.status === "ready" && levels.length === 0 && (
          <p className="loading">No levels available.</p>
        )}
        {levelsRes.status === "ready" && levels.length > 0 && (
          <div className="level-select">
            {levels.map((item) => (
              <button
                key={item.id}
                type="button"
                className={item.id === selectedLevelId ? "level-chip active" : "level-chip"}
                onClick={() => void selectLevel(item.id)}>
                {item.order}. {item.name}
              </button>
            ))}
          </div>
        )}

        {levelRes.status === "loading" && levelsRes.status === "ready" && (
          <p className="loading">Loading level…</p>
        )}
        {levelRes.status === "error" && (
          <ErrorBox
            message={levelRes.error}
            onRetry={() => {
              if (selectedLevelId !== null) {
                void selectLevel(selectedLevelId);
              }
            }} />
        )}

        {levelRes.status === "ready" && level && (
          <>
            <div className="scene-frame">
              <Scene
                locked={status === "solved"}
                resetKey={resetKey}
                guide={guide}
                onFoldingStart={handleFoldingStart}
                onFoldingEnd={handleFoldingEnd} />
            </div>

            {steps.length > 0 ? (
              <div className="instruction-card">
                <div className="instruction-head">
                  <span className="level-tag">{level.name}</span>
                  <span className="step-count">
                    {status === "solved"
                      ? "All steps complete"
                      : `Step ${stepIndex + 1} of ${steps.length}`}
                  </span>
                </div>
                <p className="step-text">
                  {status === "solved"
                    ? "Nicely folded!"
                    : steps[Math.min(stepIndex, steps.length - 1)].text}
                </p>
                {hint && status !== "solved" && <p className="step-hint">{hint}</p>}
              </div>
            ) : (
              <p>Level: {level.name}</p>
            )}

            {status === "solved" && (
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
      </div>

      {view === "progress" &&
        (username ? (
          <div className="progress-shell">
            {progressRes.status === "loading" && <p className="loading">Loading progress…</p>}
            {progressRes.status === "error" && (
              <ErrorBox message={progressRes.error} onRetry={() => void refreshProgress()} />
            )}
            {levelsRes.status === "loading" && <p className="loading">Loading levels…</p>}
            {levelsRes.status === "error" && (
              <ErrorBox message={levelsRes.error} onRetry={() => void retryLevels()} />
            )}
            {progressRes.status === "ready" && levelsRes.status === "ready" && (
              <ProgressScreen
                levels={levels}
                progress={progressRes.data ?? []}
                username={username}
                onLogout={handleLogout} />
            )}
          </div>
        ) : (
          <LoginForm onLogin={handleLogin} />
        ))}
    </main>
  );
}

export default App
