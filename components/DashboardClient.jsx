"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Search,
  Settings,
  Sparkles,
  Plus,
  Flame,
} from "lucide-react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { AppShell } from "./AppShell";
import { TransactionModal } from "./TransactionModal";
import { CategoryIcon } from "./CategoryIcon";
import { useToast } from "./ToastProvider";
import { formatRupiah, formatDateId, getCurrentMonthYear } from "@/lib/format";

export function DashboardClient({ user }) {
  const { showToast } = useToast();
  const [month] = useState(getCurrentMonthYear());
  const [data, setData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [seeding, setSeeding] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Filter inline pada kartu Transaksi Terbaru
  const [txFilter, setTxFilter] = useState("all");
  const [txSearch, setTxSearch] = useState("");

  const fetchAll = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [dashRes, catRes] = await Promise.all([
          fetch(`/api/dashboard?month=${encodeURIComponent(month)}`),
          fetch("/api/categories"),
        ]);
        if (!dashRes.ok) throw new Error("Gagal memuat dashboard");
        const dashJson = await dashRes.json();
        const catJson = catRes.ok ? await catRes.json() : { categories: [] };
        if (active) {
          setData(dashJson);
          setCategories(catJson.categories || []);
        }
      } catch (err) {
        if (active) showToast(err.message || "Gagal memuat data dashboard.", "error");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [month, refreshKey, showToast]);

  const handleSeedDemo = async () => {
    setSeeding(true);
    try {
      const res = await fetch("/api/demo/seed", { method: "POST" });
      if (!res.ok) throw new Error("Gagal memuat data contoh");
      showToast("Data contoh berhasil dimuat!");
      fetchAll();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSeeding(false);
    }
  };

  const summary = data?.summary || {
    net_balance: 0,
    monthly_income: 0,
    monthly_expense: 0,
    savings_rate: 0,
  };
  const wallets = data?.wallets || [];
  const expenseByCategory = data?.expense_by_category || [];
  const recentTransactions = useMemo(() => data?.recent_transactions || [], [data]);
  const topBudgets = data?.top_budgets || [];

  const firstName = (user?.name || "Teman").split(" ")[0];
  const savingsRate = Math.round(summary.savings_rate || 0);
  const clampedSavings = Math.max(0, Math.min(100, savingsRate));
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (clampedSavings / 100) * ringCircumference;

  // Sisa jajan aman harian berdasarkan selisih pemasukan - pengeluaran bulan ini dibagi sisa hari
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const remainingDays = Math.max(1, daysInMonth - now.getDate() + 1);
  const availableSurplus = Math.max(0, Number(summary.net_balance || 0));
  const safeDailyBudget = Math.floor(availableSurplus / remainingDays);

  const vibeLabel =
    savingsRate >= 30
      ? { text: "Mode Gacor 🔥", desc: "Dompet aman terkendali, lanjut gas!" }
      : savingsRate > 0
      ? { text: "Aman Terkendali", desc: "Arus kas positif, pertahankan ritme ini." }
      : { text: "Mode Hemat", desc: "Pantau pengeluaran agar saldo tetap terjaga." };

  const totalCategoryExpense = expenseByCategory.reduce((s, c) => s + Number(c.total || 0), 0);

  const filteredRecent = useMemo(() => {
    return recentTransactions.filter((tx) => {
      if (txFilter !== "all" && tx.type !== txFilter) return false;
      if (txSearch.trim()) {
        const q = txSearch.trim().toLowerCase();
        const hay = `${tx.note || ""} ${tx.category_name || ""} ${tx.wallet_name || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [recentTransactions, txFilter, txSearch]);

  return (
    <AppShell
      user={user}
      onQuickAdd={() => {
        setEditingTx(null);
        setModalOpen(true);
      }}
    >
      {loading && !data ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="bento-card p-6 h-56 animate-pulse lg:col-span-8" />
          <div className="bento-card p-6 h-56 animate-pulse lg:col-span-4" />
          <div className="bento-card p-6 h-56 animate-pulse lg:col-span-4" />
          <div className="bento-card p-6 h-56 animate-pulse lg:col-span-4" />
          <div className="bento-card p-6 h-56 animate-pulse lg:col-span-4" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-8 lg:grid-cols-12 gap-4 lg:gap-5">
          {/* BARIS 1 KIRI (8 col): Total Saldo Aktif */}
          <div className="bento-card p-5 lg:p-6 md:col-span-8 lg:col-span-8 flex flex-col justify-between gap-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
                Yo, <span className="font-semibold" style={{ color: "var(--text-primary)" }}>{firstName}</span> 👋{" "}
                <span className="mx-1.5 opacity-40">•</span> Total Saldo Aktif
              </p>

              <div className="flex items-center gap-2">
                {recentTransactions.length === 0 && (
                  <button
                    type="button"
                    onClick={handleSeedDemo}
                    disabled={seeding}
                    className="sakuin-btn-secondary !rounded-full flex items-center gap-1.5 px-3 py-1 text-xs"
                  >
                    <Sparkles size={13} strokeWidth={1.75} style={{ color: "var(--accent-primary-text)" }} />
                    <span>{seeding ? "Memuat..." : "Muat Data Contoh"}</span>
                  </button>
                )}
                <span
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold tabular-nums"
                  style={{
                    backgroundColor:
                      savingsRate >= 0 ? "var(--badge-income-bg)" : "var(--badge-expense-bg)",
                    color:
                      savingsRate >= 0 ? "var(--accent-primary-text)" : "var(--accent-secondary)",
                  }}
                >
                  {savingsRate >= 0 ? `↗ +${savingsRate}% rasio bulan ini` : `↘ ${savingsRate}% bulan ini`}
                </span>
              </div>
            </div>

            <div>
              <p className="font-display font-bold text-[36px] sm:text-[44px] lg:text-[48px] leading-none tracking-tight tabular-nums">
                {formatRupiah(summary.net_balance)}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{
                      backgroundColor: "var(--badge-income-bg)",
                      color: "var(--accent-primary-text)",
                    }}
                  >
                    <ArrowDownLeft size={16} strokeWidth={2} />
                  </span>
                  <div>
                    <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      Masuk
                    </p>
                    <p className="font-display font-semibold text-sm sm:text-base tabular-nums">
                      {formatRupiah(summary.monthly_income)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <span
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{
                      backgroundColor: "var(--badge-expense-bg)",
                      color: "var(--accent-secondary)",
                    }}
                  >
                    <ArrowUpRight size={16} strokeWidth={2} />
                  </span>
                  <div>
                    <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      Keluar
                    </p>
                    <p className="font-display font-semibold text-sm sm:text-base tabular-nums">
                      {formatRupiah(summary.monthly_expense)}
                    </p>
                  </div>
                </div>
              </div>

              <div
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs"
                style={{
                  backgroundColor: "var(--bg-input)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--accent-primary)" }} />
                <span style={{ color: "var(--text-secondary)" }}>Estimasi Harian:</span>
                <span className="font-display font-semibold tabular-nums" style={{ color: "var(--accent-primary-text)" }}>
                  {formatRupiah(safeDailyBudget)}
                </span>
              </div>
            </div>
          </div>

          {/* BARIS 1 KANAN (4 col): Vibe Keuangan / Saving Rate */}
          <div className="bento-card p-5 lg:p-6 md:col-span-8 lg:col-span-4 flex flex-col justify-between gap-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                Vibe Keuangan
              </span>
              <span
                className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold"
                style={{
                  backgroundColor: "rgba(251, 146, 60, 0.14)",
                  color: "#FB923C",
                }}
              >
                {vibeLabel.text}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(167, 139, 250, 0.14)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--accent-tertiary)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <div className="absolute text-center">
                  <p className="font-display font-bold text-lg leading-none tabular-nums">
                    {clampedSavings}%
                  </p>
                  <p className="text-[10px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                    Saving
                  </p>
                </div>
              </div>

              <div className="min-w-0">
                <p className="font-display font-semibold text-base">Saving Rate</p>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {vibeLabel.desc}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium"
                style={{
                  backgroundColor: "var(--badge-tertiary-bg)",
                  color: "var(--accent-tertiary)",
                }}
              >
                <Flame size={13} strokeWidth={2} />
                <span>{wallets.length} Dompet Terhubung</span>
              </div>
              <Link
                href="/analitik"
                className="p-1.5 rounded-lg opacity-60 hover:opacity-100"
                title="Lihat Analitik"
              >
                <Settings size={15} strokeWidth={1.75} />
              </Link>
            </div>
          </div>

          {/* BARIS 2 KIRI (4 col): Pengeluaran per Kategori */}
          <div className="bento-card p-5 lg:p-6 md:col-span-4 lg:col-span-4 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                Pengeluaran per Kategori
              </span>
              <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                Bulan Ini
              </span>
            </div>

            {expenseByCategory.length === 0 ? (
              <div className="py-10 text-center text-xs" style={{ color: "var(--text-muted)" }}>
                Belum ada pengeluaran bulan ini.
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="relative w-32 h-32 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={expenseByCategory}
                        dataKey="total"
                        nameKey="name"
                        innerRadius={38}
                        outerRadius={54}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {expenseByCategory.map((entry) => (
                          <Cell key={entry.id} fill={entry.color || "#FF5C8A"} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(v) => formatRupiah(v)}
                        contentStyle={{
                          backgroundColor: "var(--bg-elevated)",
                          border: "1px solid var(--border-hover)",
                          borderRadius: "10px",
                          fontSize: "11px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                      Total
                    </span>
                    <span className="font-display font-bold text-xs tabular-nums">
                      {formatRupiah(totalCategoryExpense, { compact: true }).replace("Rp ", "")}
                    </span>
                  </div>
                </div>

                <div className="flex-1 min-w-0 space-y-2.5">
                  {expenseByCategory.slice(0, 5).map((cat) => {
                    const pct =
                      totalCategoryExpense > 0
                        ? Math.round((Number(cat.total) / totalCategoryExpense) * 100)
                        : 0;
                    return (
                      <div key={cat.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <span className="truncate" style={{ color: "var(--text-secondary)" }}>
                            {cat.name}
                          </span>
                          <span className="font-display font-semibold tabular-nums shrink-0">
                            {pct}%
                          </span>
                        </div>
                        <div
                          className="w-full h-1.5 rounded-full overflow-hidden"
                          style={{ backgroundColor: "var(--bg-input)" }}
                        >
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: cat.color || "var(--accent-primary)",
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* BARIS 2 TENGAH (4 col): Dompet & E-Wallet */}
          <div className="bento-card p-5 lg:p-6 md:col-span-4 lg:col-span-4 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                Dompet & E-Wallet
              </span>
              <Link
                href="/dompet"
                className="text-xs font-semibold hover:underline"
                style={{ color: "var(--accent-primary-text)" }}
              >
                {wallets.length} Terhubung
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {wallets.slice(0, 4).map((w) => (
                <Link
                  key={w.id}
                  href="/dompet"
                  className="p-3.5 rounded-2xl transition-colors hover:opacity-90"
                  style={{
                    backgroundColor: "var(--bg-input)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div className="flex items-center gap-2 mb-2.5">
                    <span
                      className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        color: w.color || "var(--accent-primary-text)",
                      }}
                    >
                      <CategoryIcon name={w.icon} size={13} />
                    </span>
                    <span className="text-xs truncate" style={{ color: "var(--text-secondary)" }}>
                      {w.name}
                    </span>
                  </div>
                  <p className="font-display font-bold text-sm sm:text-base tabular-nums truncate">
                    {formatRupiah(w.current_balance)}
                  </p>
                </Link>
              ))}
            </div>
          </div>

          {/* BARIS 2 KANAN (4 col): Pantauan Anggaran / Kantong Impian */}
          <div className="bento-card p-5 lg:p-6 md:col-span-8 lg:col-span-4 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                Anggaran Aktif
              </span>
              <Link
                href="/anggaran"
                className="text-xs font-semibold hover:underline"
                style={{ color: "var(--accent-tertiary)" }}
              >
                {topBudgets.length} Aktif
              </Link>
            </div>

            {topBudgets.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-xs mb-3" style={{ color: "var(--text-muted)" }}>
                  Belum ada batas anggaran bulan ini.
                </p>
                <Link href="/anggaran" className="sakuin-btn-secondary inline-flex px-3.5 py-1.5 text-xs">
                  Atur Anggaran
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {topBudgets.slice(0, 3).map((b, idx) => {
                  const spent = Number(b.spent_amount || 0);
                  const limit = Number(b.limit_amount || 1);
                  const pct = Math.min(100, Math.round((spent / limit) * 100));
                  const isOver = spent > limit;
                  const barColor = isOver
                    ? "var(--accent-secondary)"
                    : idx === 1
                    ? "var(--accent-primary)"
                    : "var(--accent-tertiary)";

                  return (
                    <div key={b.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <CategoryIcon
                            name={b.category_icon}
                            size={14}
                            style={{ color: barColor }}
                          />
                          <span className="font-semibold truncate">{b.category_name}</span>
                        </div>
                        <span className="tabular-nums shrink-0" style={{ color: "var(--text-secondary)" }}>
                          {formatRupiah(spent, { compact: true })} /{" "}
                          {formatRupiah(limit, { compact: true }).replace("Rp ", "")}
                        </span>
                      </div>
                      <div
                        className="w-full h-2 rounded-full overflow-hidden"
                        style={{ backgroundColor: "var(--bg-input)" }}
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

          {/* BARIS 3 FULL (12 col): Transaksi Terbaru + Filter Inline + Search */}
          <div className="bento-card p-5 lg:p-6 md:col-span-8 lg:col-span-12">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-display font-semibold text-base lg:text-lg">
                  Transaksi Terbaru
                </h2>
                <div
                  className="inline-flex items-center gap-1 p-1 rounded-full"
                  style={{
                    backgroundColor: "var(--bg-input)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  {[
                    { id: "all", label: "Semua" },
                    { id: "income", label: "Masuk" },
                    { id: "expense", label: "Keluar" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setTxFilter(f.id)}
                      className="px-3 py-1 rounded-full text-xs font-medium transition-colors"
                      style={
                        txFilter === f.id
                          ? {
                              backgroundColor: "var(--bg-elevated)",
                              color: "var(--text-primary)",
                              border: "1px solid var(--border-hover)",
                            }
                          : { color: "var(--text-muted)" }
                      }
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative w-full sm:w-64">
                <Search
                  size={15}
                  strokeWidth={1.75}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: "var(--text-muted)" }}
                />
                <input
                  type="text"
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  placeholder="Cari transaksi..."
                  className="sakuin-input w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm"
                />
              </div>
            </div>

            {filteredRecent.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                  {recentTransactions.length === 0
                    ? "Belum ada transaksi tercatat"
                    : "Tidak ada transaksi yang cocok dengan filter"}
                </p>
                {recentTransactions.length === 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTx(null);
                      setModalOpen(true);
                    }}
                    className="sakuin-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
                  >
                    <Plus size={15} strokeWidth={2} />
                    <span>Catat Transaksi</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: "var(--border-divider)" }}>
                {filteredRecent.map((tx) => {
                  const isIncome = tx.type === "income";
                  const isTransfer = tx.type === "transfer";
                  return (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => {
                        setEditingTx(tx);
                        setModalOpen(true);
                      }}
                      className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:opacity-90 transition-opacity"
                      style={{ borderColor: "var(--border-divider)" }}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: isTransfer
                              ? "var(--badge-tertiary-bg)"
                              : isIncome
                              ? "var(--badge-income-bg)"
                              : "var(--badge-expense-bg)",
                            color: isTransfer
                              ? "var(--accent-tertiary)"
                              : isIncome
                              ? "var(--accent-primary-text)"
                              : tx.category_color || "var(--accent-secondary)",
                          }}
                        >
                          {isTransfer ? (
                            <ArrowLeftRight size={17} strokeWidth={1.75} />
                          ) : (
                            <CategoryIcon name={tx.category_icon} size={17} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">
                            {isTransfer
                              ? `Transfer: ${tx.wallet_name} → ${tx.to_wallet_name}`
                              : tx.note || tx.category_name || "Transaksi"}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
                            <span>{isTransfer ? "Transfer" : tx.category_name || "Umum"}</span>
                            <span
                              className="px-2 py-0.5 rounded-md text-[11px] font-medium"
                              style={{
                                backgroundColor: "var(--bg-input)",
                                border: "1px solid var(--border-subtle)",
                                color: "var(--text-secondary)",
                              }}
                            >
                              {tx.wallet_name}
                            </span>
                            <span>{formatDateId(tx.transaction_date)}</span>
                          </div>
                        </div>
                      </div>

                      <span
                        className="font-display font-semibold text-sm sm:text-base tabular-nums shrink-0"
                        style={{
                          color: isTransfer
                            ? "var(--accent-tertiary)"
                            : isIncome
                            ? "var(--accent-primary-text)"
                            : "var(--accent-secondary)",
                        }}
                      >
                        {isTransfer
                          ? formatRupiah(tx.amount)
                          : isIncome
                          ? `+ ${formatRupiah(tx.amount)}`
                          : `- ${formatRupiah(tx.amount)}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {recentTransactions.length > 0 && (
              <div className="mt-4 pt-3 flex justify-end" style={{ borderTop: "1px solid var(--border-divider)" }}>
                <Link
                  href="/transaksi"
                  className="text-xs font-semibold hover:underline"
                  style={{ color: "var(--accent-primary-text)" }}
                >
                  Lihat semua riwayat transaksi →
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={fetchAll}
        wallets={wallets}
        categories={categories}
        initialData={editingTx}
      />
    </AppShell>
  );
}
