import { useEffect, useState } from "react";
import { getSummary, getMonthly, getAccounts, getCategories, getInsights } from "../api";
import type { Summary, MonthlyData, Account, Category } from "../types";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import TransactionList from "./TransactionList";
import AddTransaction from "./AddTransaction";

export default function Dashboard({ onLogout }: { onLogout: () => void }) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [monthly, setMonthly] = useState<MonthlyData[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [insight, setInsight] = useState("");
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [view, setView] = useState<"dashboard" | "transactions">("dashboard");
  const [refreshKey, setRefreshKey] = useState(0);

  function refresh() { setRefreshKey(k => k + 1); }

  useEffect(() => {
    getSummary().then(r => setSummary(r.data));
    getMonthly().then(r => setMonthly(r.data));
    getAccounts().then(r => setAccounts(r.data));
    getCategories().then(r => setCategories(r.data));
  }, [refreshKey]);

  async function fetchInsight() {
    setLoadingInsight(true);
    try {
      const res = await getInsights();
      setInsight(res.data.insight);
    } finally {
      setLoadingInsight(false);
    }
  }

  const topCategories = summary?.top_categories.filter(c => c.category__name) || [];
  const totalCatSpend = topCategories.reduce((s, c) => s + Number(c.total), 0);

  const catColors = ["#3b82f6", "#6366f1", "#0ea5e9", "#8b5cf6", "#06b6d4"];

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 24px", minHeight: "100vh" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
        <div>
          <div style={{ fontSize: 11, color: "var(--text-dim)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 }}>Finance Dashboard</div>
          <h1 style={{ fontSize: 24, color: "var(--text)" }}>Overview</h1>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setView("dashboard")} style={{ ...navBtn, background: view === "dashboard" ? "var(--accent)" : "var(--surface)", color: view === "dashboard" ? "white" : "var(--text-dim)", border: view === "dashboard" ? "none" : "1px solid var(--border)" }}>
            Dashboard
          </button>
          <button onClick={() => setView("transactions")} style={{ ...navBtn, background: view === "transactions" ? "var(--accent)" : "var(--surface)", color: view === "transactions" ? "white" : "var(--text-dim)", border: view === "transactions" ? "none" : "1px solid var(--border)" }}>
            Transactions
          </button>
          <button onClick={onLogout} style={{ ...navBtn, background: "none", border: "1px solid var(--border)", color: "var(--text-dim)" }}>
            Logout
          </button>
        </div>
      </div>

      {view === "dashboard" ? (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 20 }}>
            <StatCard label="Total Balance" value={`$${Number(summary?.total_balance || 0).toFixed(2)}`} color="var(--text)" trend="Your current net worth" />
            <StatCard label="Total Income" value={`$${Number(summary?.total_income || 0).toFixed(2)}`} color="var(--income)" trend="All time income" />
            <StatCard label="Total Expenses" value={`$${Number(summary?.total_expenses || 0).toFixed(2)}`} color="var(--expense)" trend="All time expenses" />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
            <div style={card}>
              <div style={{ fontSize: 13, color: "var(--text-dim)", marginBottom: 16 }}>Monthly Expenses</div>
              {monthly.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <LineChart data={monthly}>
                    <XAxis dataKey="month" stroke="#1a3a6a" fontSize={11} tick={{ fill: "#4a7abf" }} />
                    <YAxis stroke="#1a3a6a" fontSize={11} tick={{ fill: "#4a7abf" }} />
                    <Tooltip contentStyle={{ background: "#0d1e38", border: "1px solid #1a3a6a", borderRadius: 8, color: "#e0e8f0" }} />
                    <Line type="monotone" dataKey="total" stroke="#3b82f6" strokeWidth={2} dot={{ fill: "#3b82f6", r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ height: 180, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <p style={{ color: "var(--text-dim)", fontSize: 13 }}>No data yet — add some transactions.</p>
                </div>
              )}
            </div>

            <div style={card}>
              <div style={{ fontSize: 13, color: "var(--text-dim)", marginBottom: 16 }}>Spending by Category</div>
              {topCategories.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {topCategories.map((c, i) => {
                    const pct = totalCatSpend > 0 ? Math.round((Number(c.total) / totalCatSpend) * 100) : 0;
                    return (
                      <div key={i}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                          <span style={{ fontSize: 13, color: "var(--text)" }}>{c.category__name}</span>
                          <span style={{ fontSize: 13, color: "var(--text-dim)" }}>{pct}% · ${Number(c.total).toFixed(0)}</span>
                        </div>
                        <div style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 99, height: 7 }}>
                          <div style={{ background: catColors[i % catColors.length], width: `${pct}%`, height: "100%", borderRadius: 99, transition: "width 0.4s ease" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ height: 180, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <p style={{ color: "var(--text-dim)", fontSize: 13 }}>No categorized expenses yet.</p>
                </div>
              )}
            </div>
          </div>

          <div style={{ ...card, marginBottom: 14 }}>
            <div style={{ fontSize: 13, color: "var(--text-dim)", marginBottom: 14 }}>Accounts</div>
            {accounts.length === 0 ? (
              <p style={{ color: "var(--text-dim)", fontSize: 13, margin: 0 }}>No accounts yet — go to Transactions to add one.</p>
            ) : (
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                {accounts.map(a => (
                  <div key={a.id} style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 10, padding: "14px 18px", minWidth: 160 }}>
                    <div style={{ fontSize: 11, color: "var(--text-dim)", textTransform: "capitalize", marginBottom: 4 }}>{a.account_type}</div>
                    <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 6 }}>{a.name}</div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: Number(a.balance) >= 0 ? "var(--income)" : "var(--expense)" }}>
                      ${Number(a.balance).toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ ...card, border: "1px solid var(--ai-border)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 13, color: "var(--text-dim)", marginBottom: 2 }}>AI Spending Insights</div>
                <div style={{ fontSize: 11, color: "var(--text-dim)" }}>Powered by LLaMA 3.1</div>
              </div>
              <button onClick={fetchInsight} disabled={loadingInsight}
                style={{ background: "var(--accent)", border: "none", borderRadius: 8, color: "white", padding: "9px 16px", fontSize: 13, fontWeight: 600, opacity: loadingInsight ? 0.7 : 1 }}>
                {loadingInsight ? "Analyzing..." : "Analyze my spending"}
              </button>
            </div>
            {insight ? (
              <p style={{ fontSize: 14, lineHeight: 1.8, color: "var(--text)", margin: 0, padding: "12px 16px", background: "rgba(59,130,246,0.08)", borderRadius: 8, borderLeft: "3px solid var(--accent-light)" }}>{insight}</p>
            ) : (
              <p style={{ color: "var(--text-dim)", fontSize: 13, margin: 0 }}>Click "Analyze my spending" to get AI-powered insights about your recent transactions.</p>
            )}
          </div>
        </>
      ) : (
        <div>
          <AddTransaction accounts={accounts} categories={categories} onAdded={refresh} />
          <TransactionList key={refreshKey} categories={categories} />
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, color, trend }: { label: string; value: string; color: string; trend: string }) {
  return (
    <div style={card}>
      <div style={{ fontSize: 11, color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, color, fontFamily: "Space Grotesk, sans-serif", marginBottom: 6 }}>{value}</div>
      <div style={{ fontSize: 12, color: "var(--text-dim)" }}>{trend}</div>
    </div>
  );
}

const card: React.CSSProperties = {
  background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: 20,
};

const navBtn: React.CSSProperties = {
  border: "none", borderRadius: 8, padding: "8px 16px", fontSize: 13, fontWeight: 500,
};
