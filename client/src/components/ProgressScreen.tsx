import type { LevelSummary, ProgressEntry } from "../api/types";

type ProgressScreenProps = {
  levels: LevelSummary[];
  progress: ProgressEntry[];
  username: string;
  onLogout: () => void;
};

export function ProgressScreen({ levels, progress, username, onLogout }: ProgressScreenProps) {
  const byLevel = new Map(progress.map((entry) => [entry.levelId, entry]));

  return (
    <section className="progress-screen">
      <header className="progress-header">
        <span>Signed in as {username}</span>
        <button type="button" onClick={onLogout}>
          Log out
        </button>
      </header>

      {levels.length === 0 && <p className="auth-caption">No levels yet.</p>}

      <ul className="progress-list">
        {levels.map((level) => {
          const entry = byLevel.get(level.id);
          return (
            <li key={level.id}>
              <span className="level-name">
                {level.order}. {level.name}
              </span>
              <span className="level-par">par {level.par}</span>
              <span className={entry ? "level-status-done" : "level-status-todo"}>
                {entry ? `Solved — best ${entry.moves}` : "Not solved"}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
