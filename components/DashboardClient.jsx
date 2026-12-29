"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Wallet,
  TrendingUp,
  Plus,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { AppShell } from "./AppShell";
import { TransactionModal } from "./TransactionModal";
import { CategoryIcon } from "./CategoryIcon";
import { useToast } from "./ToastProvider";
import { formatRupiah, formatDateId, formatMonthYearId, getCurrentMonthYear } from "@/lib/format";

export function DashboardClient({ user }) {
  const { showToast } = useToast();
  const [month, setMonth] = useState(getCurrentMonthYear());
  const [data, setData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [seeding, setSeeding] = useState(false);

  const [refreshKey, setRefreshKey] = useState(0);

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
  const monthlyTrend = data?.monthly_trend || [];
  const recentTransactions = data?.recent_transactions || [];
  const topBudgets = data?.top_budgets || [];

  const clampedSavings = Math.max(0, Math.min(100, summary.savings_rate || 0));
  const ringRadius = 36;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (clampedSavings / 100) * ringCircumference;

  return (
    <AppShell
      user={user}
      title="Ringkasan Keuangan"
      subtitle={`Periode ${formatMonthYearId(month)}`}
      onQuickAdd={() => {
        setEditingTx(null);
        setModalOpen(true);
      }}
    >
      {/* Filter Bulan */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
            Periode:
          </span>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="sakuin-input px-3 py-1.5 text-sm font-medium"
          />
        </div>
        {!loading && recentTransactions.length === 0 && (
          <button
            type="button"
            onClick={handleSeedDemo}
            disabled={seeding}
            className="sakuin-btn-secondary flex items-center gap-2 px-3.5 py-2 text-xs"
          >
            <Sparkles size={15} strokeWidth={1.75} style={{ color: "var(--accent-primary-text)" }} />
            <span>{seeding ? "Memuat..." : "Muat Data Contoh"}</span>
          </button>
        )}
      </div>

      {loading && !data ? (
        <div className="grid grid-cols-1 md:grid-cols-8 lg:grid-cols-12 gap-4 lg:gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bento-card p-6 h-40 animate-pulse md:col-span-4 lg:col-span-4"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-8 lg:grid-cols-12 gap-4 lg:gap-5">
          {/* Kartu Saldo Bersih (6 col) */}
          <div className="bento-card p-5 lg:p-6 md:col-span-8 lg:col-span-6 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                Total Saldo Bersih
              </span>
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
                style={{
                  backgroundColor: "var(--badge-income-bg)",
                  color: "var(--accent-primary-text)",
                }}
              >
                <Wallet size={13} strokeWidth={1.75} />
                {wallets.length} Dompet
              </span>
            </div>

            <div>
              <p className="font-display font-bold text-[32px] md:text-[44px] leading-tight tracking-tight tabular-nums">
                {formatRupiah(summary.net_balance)}
              </p>
              <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                Akumulasi seluruh saldo dompet aktif secara real-time
              </p>
            </div>

            <div className="flex flex-wrap gap-2 mt-5 pt-4" style={{ borderTop: "1px solid var(--border-divider)" }}>
              {wallets.slice(0, 4).map((w) => (
                <div
                  key={w.id}
                  className="px-3 py-1.5 rounded-xl text-xs flex items-center gap-2"
                  style={{
                    backgroundColor: "var(--bg-input)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: w.color || "#C6FF3D" }}
                  />
                  <span style={{ color: "var(--text-secondary)" }}>{w.name}:</span>
                  <span className="font-display font-semibold tabular-nums">
                    {formatRupiah(w.current_balance, { compact: true })}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Pemasukan & Pengeluaran Bulan Ini (3 + 3 col -> 6 col) */}
          <div className="md:col-span-8 lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-5">
            {/* Pemasukan */}
            <div className="bento-card p-5 lg:p-6 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                  Pemasukan
                </span>
                <span
                  className="w-8 h-8 rounded-full flex items-center justify-center"
                  style={{
                    backgroundColor: "var(--badge-income-bg)",
                    color: "var(--accent-primary-text)",
                  }}
                >
                  <ArrowDownLeft size={16} strokeWidth={1.75} />
                </span>
              </div>
              <div className="mt-4">
                <p
                  className="font-display font-bold text-2xl lg:text-[28px] tabular-nums"
                  style={{ color: "var(--accent-primary-text)" }}
                >
                  {formatRupiah(summary.monthly_income)}
                </p>
                <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                  Bulan {formatMonthYearId(month)}
                </p>
              </div>
            </div>

            {/* Pengeluaran */}
            <div className="bento-card p-5 lg:p-6 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                  Pengeluaran
                </span>
                <span
                  className="w-8 h-8 rounded-full flex items-center justify-center"
                  style={{
                    backgroundColor: "var(--badge-expense-bg)",
                    color: "var(--accent-secondary)",
                  }}
                >
                  <ArrowUpRight size={16} strokeWidth={1.75} />
                </span>
              </div>
              <div className="mt-4">
                <p
                  className="font-display font-bold text-2xl lg:text-[28px] tabular-nums"
                  style={{ color: "var(--accent-secondary)" }}
                >
                  {formatRupiah(summary.monthly_expense)}
                </p>
                <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                  Bulan {formatMonthYearId(month)}
                </p>
              </div>
            </div>

            {/* Rasio Tabungan (span 2) */}
            <div className="bento-card p-5 lg:p-6 sm:col-span-2 flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp size={15} strokeWidth={1.75} style={{ color: "var(--accent-tertiary)" }} />
                  <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                    Rasio Tabungan Bulan Ini
                  </span>
                </div>
                <p className="font-display font-bold text-2xl tabular-nums">
                  {summary.savings_rate}%
                </p>
                <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                  {summary.monthly_income > 0
                    ? `Selisih bersih ${formatRupiah(summary.monthly_income - summary.monthly_expense)}`
                    : "Belum ada pemasukan tercatat di bulan ini"}
                </p>
              </div>

              <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 88 88">
                  <circle
                    cx="44"
                    cy="44"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(167, 139, 250, 0.14)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="44"
                    cy="44"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--accent-tertiary)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <span className="absolute font-display font-bold text-xs tabular-nums">
                  {Math.round(clampedSavings)}%
                </span>
              </div>
            </div>
          </div>

          {/* Grafik Tren Arus Kas (8 col) */}
          <div className="bento-card p-5 lg:p-6 md:col-span-8 lg:col-span-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display font-semibold text-base lg:text-lg">
                  Tren Arus Kas 6 Bulan
                </h2>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Perbandingan pemasukan dan pengeluaran bulanan
                </p>
              </div>
              <Link
                href="/analitik"
                className="text-xs font-medium flex items-center gap-1 hover:underline"
                style={{ color: "var(--accent-primary-text)" }}
              >
                <span>Detail</span>
                <ChevronRight size={14} strokeWidth={1.75} />
              </Link>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyTrend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <XAxis
                    dataKey="label"
                    stroke="#71717A"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#71717A"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatRupiah(v, { compact: true })}
                  />
                  <Tooltip
                    formatter={(value) => formatRupiah(value)}
                    contentStyle={{
                      backgroundColor: "var(--bg-elevated)",
                      border: "1px solid var(--border-hover)",
                      borderRadius: "12px",
                      color: "var(--text-primary)",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="income" name="Pemasukan" fill="#C6FF3D" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" name="Pengeluaran" fill="#FF5C8A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Distribusi Pengeluaran (4 col) */}
          <div className="bento-card p-5 lg:p-6 md:col-span-8 lg:col-span-4 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display font-semibold text-base lg:text-lg">
                Pengeluaran Kategori
              </h2>
            </div>

            {expenseByCategory.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
                <p className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
                  Belum ada pengeluaran
                </p>
                <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                  Catat pengeluaran pertama Anda bulan ini.
                </p>
              </div>
            ) : (
              <>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={expenseByCategory}
                        dataKey="total"
                        nameKey="name"
                        innerRadius={45}
                        outerRadius={70}
                        paddingAngle={3}
                      >
                        {expenseByCategory.map((entry) => (
                          <Cell key={entry.id} fill={entry.color || "#FF5C8A"} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => formatRupiah(value)}
                        contentStyle={{
                          backgroundColor: "var(--bg-elevated)",
                          border: "1px solid var(--border-hover)",
                          borderRadius: "12px",
                          color: "var(--text-primary)",
                          fontSize: "12px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2 mt-2">
                  {expenseByCategory.slice(0, 4).map((cat) => (
                    <div key={cat.id} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: cat.color || "#FF5C8A" }}
                        />
                        <span className="truncate" style={{ color: "var(--text-secondary)" }}>
                          {cat.name}
                        </span>
                      </div>
                      <span className="font-display font-semibold tabular-nums shrink-0">
                        {formatRupiah(cat.total)}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Transaksi Terbaru (7 col) */}
          <div className="bento-card p-5 lg:p-6 md:col-span-8 lg:col-span-7">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-semibold text-base lg:text-lg">
                Transaksi Terbaru
              </h2>
              <Link
                href="/transaksi"
                className="text-xs font-medium flex items-center gap-1 hover:underline"
                style={{ color: "var(--accent-primary-text)" }}
              >
                <span>Lihat Semua</span>
                <ChevronRight size={14} strokeWidth={1.75} />
              </Link>
            </div>

            {recentTransactions.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                  Belum ada transaksi tercatat
                </p>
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
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: "var(--border-divider)" }}>
                {recentTransactions.map((tx) => {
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
                      className="w-full py-3 flex items-center justify-between gap-3 text-left hover:opacity-90 transition-opacity"
                      style={{ borderColor: "var(--border-divider)" }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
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
                          <p className="text-xs truncate" style={{ color: "var(--text-muted)" }}>
                            {formatDateId(tx.transaction_date)} • {tx.wallet_name}
                            {!isTransfer && tx.category_name ? ` • ${tx.category_name}` : ""}
                          </p>
                        </div>
                      </div>

                      <span
                        className="font-display font-semibold text-sm tabular-nums shrink-0"
                        style={{
                          color: isTransfer
                            ? "var(--accent-tertiary)"
                            : isIncome
                            ? "var(--accent-primary-text)"
                            : "var(--text-primary)",
                        }}
                      >
                        {isTransfer
                          ? formatRupiah(tx.amount)
                          : formatRupiah(isIncome ? tx.amount : -tx.amount, { showPlus: isIncome })}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Anggaran Bulan Ini (5 col) */}
          <div className="bento-card p-5 lg:p-6 md:col-span-8 lg:col-span-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-semibold text-base lg:text-lg">
                Pantauan Anggaran
              </h2>
              <Link
                href="/anggaran"
                className="text-xs font-medium flex items-center gap-1 hover:underline"
                style={{ color: "var(--accent-primary-text)" }}
              >
                <span>Atur</span>
                <ChevronRight size={14} strokeWidth={1.75} />
              </Link>
            </div>

            {topBudgets.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-medium mb-1" style={{ color: "var(--text-secondary)" }}>
                  Belum ada batas anggaran
                </p>
                <p className="text-xs mb-3" style={{ color: "var(--text-muted)" }}>
                  Tetapkan batas pengeluaran per kategori agar keuangan tetap terkendali.
                </p>
                <Link href="/anggaran" className="sakuin-btn-secondary inline-flex px-4 py-2 text-xs">
                  Buat Anggaran
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {topBudgets.map((b) => {
                  const spent = Number(b.spent_amount || 0);
                  const limit = Number(b.limit_amount || 1);
                  const pct = Math.min(100, Math.round((spent / limit) * 100));
                  const isOver = spent > limit;
                  const isWarn = !isOver && pct >= 80;
                  const barColor = isOver
                    ? "var(--accent-secondary)"
                    : isWarn
                    ? "#FB923C"
                    : "var(--accent-tertiary)";

                  return (
                    <div key={b.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">{b.category_name}</span>
                        <span className="tabular-nums" style={{ color: "var(--text-secondary)" }}>
                          {formatRupiah(spent)} / {formatRupiah(limit)}
                        </span>
                      </div>
                      <div
                        className="w-full h-2 rounded-full overflow-hidden"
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
