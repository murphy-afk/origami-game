import { useState } from "react";
import { apiRequest, setSession } from "../api/client";
import type { AuthResponse } from "../api/types";

type LoginFormProps = {
  onLogin: (username: string) => void;
};

export function LoginForm({ onLogin }: LoginFormProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(action: "login" | "register") {
    setBusy(true);
    setError(null);
    try {
      const data = await apiRequest<AuthResponse>(`/api/auth/${action}`, {
        method: "POST",
        body: { username, password },
      });
      setSession(data.token, data.user.username);
      onLogin(data.user.username);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="auth-form"
      onSubmit={(event) => {
        event.preventDefault();
        void submit("login");
      }}
    >
      <p className="auth-caption">Log in to track your progress.</p>
      <input
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        placeholder="Username"
        autoComplete="username"
      />
      <input
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder="Password"
        autoComplete="current-password"
      />
      {error && <p className="auth-error">{error}</p>}
      <div className="auth-actions">
        <button type="submit" disabled={busy}>
          Log in
        </button>
        <button type="button" disabled={busy} onClick={() => void submit("register")}>
          Register
        </button>
      </div>
    </form>
  );
}
