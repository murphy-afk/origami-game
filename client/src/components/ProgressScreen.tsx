import type { LevelSummary, ProgressEntry } from "../api/types";

type ProgressScreenProps = {
  levels: LevelSummary[];
  progress: ProgressEntry[];
  username: string;
  onLogout: () => void;
};

function Stars({ difficulty }: { difficulty: number }) {
  return (
    <span className="stars" aria-label={`Difficulty ${difficulty} of 5`}>
      {Array.from({ length: 5 }, (_, index) => (
        <span key={index} className={index < difficulty ? "star on" : "star"}>
          ★
        </span>
      ))}
    </span>
  );
}

export function ProgressScreen({ levels, progress, username, onLogout }: ProgressScreenProps) {
  const byLevel = new Map(progress.map((entry) => [entry.levelId, entry]));

  return (
    <section className="progress-screen">
      <header className="progress-header">
        <span className="user-chip">
          <span className="avatar" aria-hidden="true">
            {username.charAt(0).toUpperCase()}
          </span>
          {username}
        </span>
        <button type="button" onClick={onLogout}>
          Log out
        </button>
      </header>

      {levels.length === 0 && (
        <div className="empty-state">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2 L22 20 L12 15 Z" fill="var(--accent)" />
            <path d="M12 2 L2 20 L12 15 Z" fill="var(--accent)" opacity="0.5" />
          </svg>
          <p>No levels yet — check back soon.</p>
        </div>
      )}

      <ul className="progress-list">
        {levels.map((level) => {
          const entry = byLevel.get(level.id);
          return (
            <li key={level.id} className={entry ? "solved" : ""}>
              <span className="level-badge">{level.order}</span>
              <span className="level-info">
                <span className="level-name">{level.name}</span>
                <span className="level-meta">
                  <Stars difficulty={level.difficulty} />
                  <span className="level-par">par {level.par}</span>
                </span>
              </span>
              {entry ? (
                <span className="status-badge done">✓ Best {entry.moves}</span>
              ) : (
                <span className="status-badge todo">Not solved</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
