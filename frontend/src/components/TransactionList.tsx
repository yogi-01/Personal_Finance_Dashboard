import { useEffect, useState } from "react";
import { getTransactions, deleteTransaction } from "../api";
import type { Transaction, Category } from "../types";

export default function TransactionList({ categories }: { categories: Category[] }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filterCategory, setFilterCategory] = useState("");
  const [filterType, setFilterType] = useState("");

  async function load() {
    const params: Record<string, string> = {};
    if (filterCategory) params.category = filterCategory;
    if (filterType) params.type = filterType;
    const res = await getTransactions(params);
    setTransactions(res.data);
  }

  useEffect(() => { load(); }, [filterCategory, filterType]);

  async function handleDelete(id: number) {
    await deleteTransaction(id);
    load();
  }

  return (
    <div>
      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} style={filterStyle}>
          <option value="">All categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={filterType} onChange={e => setFilterType(e.target.value)} style={filterStyle}>
          <option value="">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
      </div>
      {transactions.length === 0 ? (
        <p style={{ color: "var(--text-dim)" }}>No transactions found.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {transactions.map(t => (
            <div key={t.id} style={{
              background: "var(--surface)", border: "1px solid var(--border)",
              borderRadius: 10, padding: "14px 16px",
              display: "flex", justifyContent: "space-between", alignItems: "center"
            }}>
              <div>
                <div style={{ fontWeight: 500, marginBottom: 4 }}>{t.description}</div>
                <div style={{ fontSize: 12, color: "var(--text-dim)" }}>
                  {t.date} · {t.account_name}
                  {t.category_name && ` · ${t.category_name}`}
                  {t.ai_categorized && (
                    <span style={{ marginLeft: 6, background: "var(--accent)", color: "white",
                      borderRadius: 4, padding: "1px 6px", fontSize: 10, fontWeight: 600 }}>AI</span>
                  )}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{
                  fontSize: 16, fontWeight: 700,
                  color: t.transaction_type === "income" ? "var(--income)" : "var(--expense)"
                }}>
                  {t.transaction_type === "income" ? "+" : "-"}${Number(t.amount).toFixed(2)}
                </span>
                <button onClick={() => handleDelete(t.id)}
                  style={{ background: "none", border: "none", color: "var(--text-dim)", fontSize: 16, padding: 4 }}>
                  x
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const filterStyle: React.CSSProperties = {
  padding: "8px 12px", background: "var(--surface)",
  border: "1px solid var(--border)", borderRadius: 8,
  color: "var(--text)", fontSize: 13, outline: "none",
};