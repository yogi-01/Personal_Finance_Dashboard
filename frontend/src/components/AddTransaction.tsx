import { useState } from "react";
import { createTransaction, createAccount, createCategory } from "../api";
import type { Account, Category } from "../types";

export default function AddTransaction({
  accounts, categories, onAdded
}: {
  accounts: Account[];
  categories: Category[];
  onAdded: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"transaction" | "account" | "category">("transaction");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [account, setAccount] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("expense");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [category, setCategory] = useState("");

  const [accName, setAccName] = useState("");
  const [accType, setAccType] = useState("checking");
  const [accBalance, setAccBalance] = useState("");

  const [catName, setCatName] = useState("");
  const [catColor, setCatColor] = useState("#6366f1");

  async function handleAddTransaction(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await createTransaction({
        account: Number(account),
        amount,
        description,
        transaction_type: type,
        date,
        ...(category ? { category: Number(category) } : {}),
      });
      setAmount(""); setDescription(""); setCategory("");
      setOpen(false);
      onAdded();
    } catch (err: any) {
      setError(JSON.stringify(err.response?.data));
    } finally {
      setLoading(false);
    }
  }

  async function handleAddAccount(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await createAccount({ name: accName, account_type: accType, balance: accBalance });
      setAccName(""); setAccBalance("");
      setOpen(false);
      onAdded();
    } finally {
      setLoading(false);
    }
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await createCategory({ name: catName, color: catColor });
      setCatName("");
      setOpen(false);
      onAdded();
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <button onClick={() => { setOpen(true); setTab("transaction"); }} style={primaryBtn}>+ Add Transaction</button>
        <button onClick={() => { setOpen(true); setTab("account"); }} style={secondaryBtn}>+ Account</button>
        <button onClick={() => { setOpen(true); setTab("category"); }} style={secondaryBtn}>+ Category</button>
      </div>
    );
  }

  return (
    <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: 20, marginBottom: 20 }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {(["transaction", "account", "category"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            style={{ border: "none", borderRadius: 8, padding: "6px 14px", fontSize: 13,
              background: tab === t ? "var(--accent)" : "var(--bg)",
              color: tab === t ? "white" : "var(--text-dim)" }}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
        <button onClick={() => setOpen(false)}
          style={{ marginLeft: "auto", background: "none", border: "none", color: "var(--text-dim)", fontSize: 18 }}>x</button>
      </div>

      {tab === "transaction" && (
        <form onSubmit={handleAddTransaction}>
          <select value={account} onChange={e => setAccount(e.target.value)} required style={inputStyle}>
            <option value="">Select account</option>
            {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <input placeholder="Amount" type="number" step="0.01" value={amount}
              onChange={e => setAmount(e.target.value)} required style={inputStyle} />
            <select value={type} onChange={e => setType(e.target.value)} style={inputStyle}>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>
          <input placeholder="Description (AI will auto-categorize)" value={description}
            onChange={e => setDescription(e.target.value)} required style={inputStyle} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} required style={inputStyle} />
            <select value={category} onChange={e => setCategory(e.target.value)} style={inputStyle}>
              <option value="">Auto-categorize (AI)</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          {error && <p style={{ color: "var(--expense)", fontSize: 13 }}>{error}</p>}
          <button type="submit" disabled={loading} style={primaryBtn}>
            {loading ? "Adding..." : "Add Transaction"}
          </button>
        </form>
      )}

      {tab === "account" && (
        <form onSubmit={handleAddAccount}>
          <input placeholder="Account name" value={accName}
            onChange={e => setAccName(e.target.value)} required style={inputStyle} />
          <select value={accType} onChange={e => setAccType(e.target.value)} style={inputStyle}>
            <option value="checking">Checking</option>
            <option value="savings">Savings</option>
            <option value="credit">Credit Card</option>
          </select>
          <input placeholder="Initial balance" type="number" step="0.01" value={accBalance}
            onChange={e => setAccBalance(e.target.value)} required style={inputStyle} />
          <button type="submit" disabled={loading} style={primaryBtn}>
            {loading ? "Adding..." : "Add Account"}
          </button>
        </form>
      )}

      {tab === "category" && (
        <form onSubmit={handleAddCategory}>
          <input placeholder="Category name (e.g. Food, Transport)" value={catName}
            onChange={e => setCatName(e.target.value)} required style={inputStyle} />
          <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 10 }}>
            <input type="color" value={catColor} onChange={e => setCatColor(e.target.value)}
              style={{ width: 40, height: 40, border: "none", borderRadius: 8, cursor: "pointer", background: "none" }} />
            <span style={{ fontSize: 13, color: "var(--text-dim)" }}>Pick a color for charts</span>
          </div>
          <button type="submit" disabled={loading} style={primaryBtn}>
            {loading ? "Adding..." : "Add Category"}
          </button>
        </form>
      )}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  display: "block", width: "100%", marginBottom: 10,
  padding: "10px 14px", background: "var(--bg)",
  border: "1px solid var(--border)", borderRadius: 8,
  color: "var(--text)", fontSize: 14, outline: "none",
};

const primaryBtn: React.CSSProperties = {
  padding: "10px 18px", background: "var(--accent)",
  border: "none", borderRadius: 8, color: "white", fontWeight: 600, fontSize: 14,
};

const secondaryBtn: React.CSSProperties = {
  padding: "10px 18px", background: "var(--surface)",
  border: "1px solid var(--border)", borderRadius: 8, color: "var(--text-dim)", fontSize: 14,
};