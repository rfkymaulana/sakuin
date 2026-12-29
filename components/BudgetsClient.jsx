"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, AlertTriangle } from "lucide-react";
import { AppShell } from "./AppShell";
import { CategoryIcon } from "./CategoryIcon";
import { useToast } from "./ToastProvider";
import { formatRupiah, formatMonthYearId, getCurrentMonthYear } from "@/lib/format";

function formatNumberInput(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  return digits ? Number(digits).toLocaleString("id-ID") : "";
}

export function BudgetsClient({ user }) {
  const { showToast } = useToast();
  const [month, setMonth] = useState(getCurrentMonthYear());
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [categoryId, setCategoryId] = useState("");
  const [limitDisplay, setLimitDisplay] = useState("");
  const [saving, setSaving] = useState(false);

  const [refreshKey, setRefreshKey] = useState(0);

  const loadData = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [bRes, cRes] = await Promise.all([
          fetch(`/api/budgets?month=${encodeURIComponent(month)}`),
          fetch("/api/categories?type=expense"),
        ]);
        if (bRes.ok && active) {
          const bJson = await bRes.json();
          setBudgets(bJson.budgets || []);
        }
        if (cRes.ok && active) {
          const cJson = await cRes.json();
          const cats = cJson.categories || [];
          setCategories(cats);
          setCategoryId((prev) => prev || (cats[0]?.id ? String(cats[0].id) : ""));
        }
      } catch {
        if (active) showToast("Gagal memuat data anggaran.", "error");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [month, refreshKey, showToast]);

  const handleSave = async (e) => {
    e.preventDefault();
    const limitAmount = Number(String(limitDisplay || "").replace(/\D/g, ""));
    if (!categoryId || limitAmount <= 0) {
      showToast("Pilih kategori dan masukkan batas anggaran yang valid.", "error");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category_id: Number(categoryId),
          month_year: month,
          limit_amount: limitAmount,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan anggaran");
      showToast("Anggaran berhasil disimpan.");
      setLimitDisplay("");
      loadData();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Hapus batas anggaran ini?")) return;
    try {
      const res = await fetch(`/api/budgets/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus anggaran");
      showToast("Anggaran dihapus.");
      loadData();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  return (
    <AppShell
      user={user}
      title="Anggaran Bulanan"
      subtitle={`Kontrol batas pengeluaran kategori untuk ${formatMonthYearId(month)}`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Form Tambah / Update Anggaran */}
        <div className="bento-card p-5 lg:p-6 lg:col-span-4 h-fit">
          <h2 className="font-display font-semibold text-lg mb-4">Atur Batas Anggaran</h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Bulan
              </label>
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="sakuin-input w-full px-3.5 py-2.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Kategori Pengeluaran
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="sakuin-input w-full px-3.5 py-2.5 text-sm"
                required
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Batas Nominal (Rp)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={limitDisplay}
                onChange={(e) => setLimitDisplay(formatNumberInput(e.target.value))}
                placeholder="Mis. 1.500.000"
                className="sakuin-input w-full px-3.5 py-2.5 text-sm font-display font-semibold tabular-nums"
                required
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="sakuin-btn-primary w-full py-2.5 px-4 text-sm flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Plus size={16} strokeWidth={2} />
              <span>{saving ? "Menyimpan..." : "Simpan Anggaran"}</span>
            </button>
          </form>
        </div>

        {/* Daftar Progress Anggaran */}
        <div className="bento-card p-5 lg:p-6 lg:col-span-8">
          <h2 className="font-display font-semibold text-lg mb-4">
            Realisasi Anggaran ({formatMonthYearId(month)})
          </h2>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-20 rounded-2xl animate-pulse"
                  style={{ backgroundColor: "var(--bg-elevated)" }}
                />
              ))}
            </div>
          ) : budgets.length === 0 ? (
            <div className="py-14 text-center">
              <p className="text-sm font-semibold mb-1">Belum ada anggaran di bulan ini</p>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Tambahkan batas anggaran pada panel di sebelah kiri.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {budgets.map((b) => {
                const spent = Number(b.spent_amount || 0);
                const limit = Number(b.limit_amount || 1);
                const rawPct = Math.round((spent / limit) * 100);
                const pct = Math.min(100, rawPct);
                const isOver = spent > limit;
                const isWarn = !isOver && rawPct >= 80;
                const barColor = isOver
                  ? "var(--accent-secondary)"
                  : isWarn
                  ? "#FB923C"
                  : "var(--accent-tertiary)";

                return (
                  <div
                    key={b.id}
                    className="p-4 rounded-2xl"
                    style={{
                      backgroundColor: "var(--bg-input)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-3 mb-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: "var(--badge-tertiary-bg)",
                            color: b.category_color || "var(--accent-tertiary)",
                          }}
                        >
                          <CategoryIcon name={b.category_icon} size={17} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold truncate">{b.category_name}</p>
                            {isOver && (
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold"
                                style={{
                                  backgroundColor: "var(--badge-expense-bg)",
                                  color: "var(--accent-secondary)",
                                }}
                              >
                                <AlertTriangle size={11} strokeWidth={2} />
                                Melebihi Batas
                              </span>
                            )}
                            {isWarn && (
                              <span
                                className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold"
                                style={{
                                  backgroundColor: "rgba(251, 146, 60, 0.14)",
                                  color: "#FB923C",
                                }}
                              >
                                Hampir Penuh
                              </span>
                            )}
                          </div>
                          <p className="text-xs tabular-nums" style={{ color: "var(--text-secondary)" }}>
                            Terpakai {formatRupiah(spent)} dari {formatRupiah(limit)} ({rawPct}%)
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDelete(b.id)}
                        className="p-2 rounded-lg opacity-60 hover:opacity-100"
                        style={{ color: "var(--accent-secondary)" }}
                        aria-label="Hapus anggaran"
                      >
                        <Trash2 size={16} strokeWidth={1.75} />
                      </button>
                    </div>

                    <div
                      className="w-full h-2.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: "var(--badge-tertiary-bg)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: barColor }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
