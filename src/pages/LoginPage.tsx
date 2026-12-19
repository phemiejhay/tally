import { useState, type FormEvent } from "react";
import { login, register } from "../auth/auth";

type Mode = "login" | "register";
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function LoginPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [shopName, setShopName] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    if (!EMAIL.test(email.trim()))
      return setError("Enter a valid email address.");
    if (mode === "register") {
      if (!shopName.trim()) return setError("Enter your shop name.");
      if (!name.trim()) return setError("Enter your name.");
      if (password.length < 8)
        return setError("Use a password with at least 8 characters.");
    } else if (!password) {
      return setError("Enter your password.");
    }

    setError("");
    setBusy(true);
    try {
      if (mode === "login") await login(email, password);
      else await register({ shopName, name, email, password });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="brand-row">
          <svg
            viewBox="0 0 28 28"
            width="30"
            height="30"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="2.6"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M7 5v18M12 5v18M17 5v18M22 5v18M3 20L26 8" />
          </svg>
          Tally
        </div>
        <p className="lead">
          Sales, stock and who owes you. Works even when the network doesn’t.
        </p>

        <div
          className="seg"
          role="group"
          aria-label="Sign in or create an account"
        >
          <button
            type="button"
            className={mode === "login" ? "on" : ""}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Log in
          </button>
          <button
            type="button"
            className={mode === "register" ? "on" : ""}
            onClick={() => {
              setMode("register");
              setError("");
            }}
          >
            Create a shop
          </button>
        </div>

        <form className="card form" onSubmit={handleSubmit}>
          {mode === "register" && (
            <>
              <label>
                Shop name
                <input
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="Mama Tunde Stores"
                />
              </label>
              <label>
                Your name
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Tunde Adeyemi"
                  autoComplete="name"
                />
              </label>
            </>
          )}

          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
            />
          </label>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <button className="primary" type="submit" disabled={busy}>
            {busy
              ? "Please wait…"
              : mode === "login"
                ? "Log in"
                : "Create my shop"}
          </button>
        </form>
      </div>
    </div>
  );
}
