import { useState } from "react";
import { login, register, logout } from "./api";
import Dashboard from "./components/Dashboard";

function AuthScreen({ onLoggedIn }: { onLoggedIn: () => void }) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isRegister) await register(email, username, password);
      await login(email, password);
      onLoggedIn();
    } catch (err: any) {
      setError(err.response?.data?.detail || JSON.stringify(err.response?.data) || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg)" }}>
      <div style={{ width: 380 }}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ width: 48, height: 48, background: "var(--accent)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", fontSize: 22 }}>$</div>
          <div style={{ fontSize: 12, color: "var(--text-dim)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>Finance Dashboard</div>
          <h1 style={{ fontSize: 26, color: "var(--text)" }}>{isRegister ? "Create account" : "Welcome back"}</h1>
        </div>
        <form onSubmit={handleSubmit}>
          <input type="email" placeholder="Email address" value={email}
            onChange={e => setEmail(e.target.value)} required style={inputStyle} />
          {isRegister && (
            <input placeholder="Username" value={username}
              onChange={e => setUsername(e.target.value)} required style={inputStyle} />
          )}
          <input type="password" placeholder="Password" value={password}
            onChange={e => setPassword(e.target.value)} required style={inputStyle} />
          {error && <p style={{ color: "var(--expense)", fontSize: 13, margin: "0 0 12px", padding: "8px 12px", background: "rgba(244,63,94,0.1)", borderRadius: 8, border: "1px solid rgba(244,63,94,0.2)" }}>{error}</p>}
          <button type="submit" disabled={loading} style={primaryBtn}>
            {loading ? "Please wait..." : isRegister ? "Create account" : "Sign in"}
          </button>
        </form>
        <button onClick={() => setIsRegister(!isRegister)}
          style={{ width: "100%", marginTop: 14, background: "none", border: "none", color: "var(--text-dim)", fontSize: 13, padding: 8, textDecoration: "underline" }}>
          {isRegister ? "Already have an account? Sign in" : "Need an account? Register"}
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [loggedIn, setLoggedIn] = useState(!!localStorage.getItem("token"));
  return loggedIn ? (
    <Dashboard onLogout={() => { logout(); setLoggedIn(false); }} />
  ) : (
    <AuthScreen onLoggedIn={() => setLoggedIn(true)} />
  );
}

const inputStyle: React.CSSProperties = {
  display: "block", width: "100%", marginBottom: 12,
  padding: "13px 16px", background: "var(--surface)",
  border: "1px solid var(--border)", borderRadius: 10,
  color: "var(--text)", fontSize: 14, outline: "none",
};

const primaryBtn: React.CSSProperties = {
  width: "100%", padding: "13px 16px", background: "var(--accent)",
  border: "none", borderRadius: 10, color: "white", fontWeight: 600, fontSize: 14,
  transition: "background 0.15s",
};