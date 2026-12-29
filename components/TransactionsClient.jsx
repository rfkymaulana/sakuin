"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Pencil,
  Trash2,
  ArrowLeftRight,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  Calendar,
} from "lucide-react";
import { AppShell } from "./AppShell";
import { TransactionModal } from "./TransactionModal";
import { CategoryIcon } from "./CategoryIcon";
import { useToast } from "./ToastProvider";
import { formatRupiah, formatDateId, formatMonthYearId, getCurrentMonthYear } from "@/lib/format";

function getGroupLabel(dateStr) {
  const clean = String(dateStr || "").slice(0, 10);
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const yesterdayDate = new Date(now);
  yesterdayDate.setDate(now.getDate() - 1);
  const yesterday = yesterdayDate.toISOString().slice(0, 10);

  if (clean === today) return "Hari Ini";
  if (clean === yesterday) return "Kemarin";
  return formatDateId(clean, "d MMM yyyy");
}

export function TransactionsClient({ user }) {
  const { showToast } = useToast();
  const [transactions, setTransactions] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [walletId, setWalletId] = useState("");
  const [month, setMonth] = useState(getCurrentMonthYear());
  const [quickRange, setQuickRange] = useState("month"); // month | 7days | all

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadTransactions = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [wRes, cRes] = await Promise.all([fetch("/api/wallets"), fetch("/api/categories")]);
        if (wRes.ok && active) {
          const wJson = await wRes.json();
          setWallets(wJson.wallets || []);
        }
        if (cRes.ok && active) {
          const cJson = await cRes.json();
          setCategories(cJson.categories || []);
        }
      } catch {
        // Abaikan error meta sementara
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const params = new URLSearchParams();
        params.set("limit", "100");
        if (search.trim()) params.set("search", search.trim());
        if (type) params.set("type", type);
        if (walletId) params.set("walletId", walletId);
        if (quickRange === "month" && month) params.set("month", month);

        const res = await fetch(`/api/transactions?${params.toString()}`);
        if (!res.ok) throw new Error("Gagal memuat transaksi");
        const json = await res.json();
        if (active) {
          let rows = json.transactions || [];
          if (quickRange === "7days") {
            const cutoff = new Date();
            cutoff.setDate(cutoff.getDate() - 7);
            const cutoffStr = cutoff.toISOString().slice(0, 10);
            rows = rows.filter((r) => String(r.transaction_date).slice(0, 10) >= cutoffStr);
          }
          setTransactions(rows);
        }
      } catch (err) {
        if (active) showToast(err.message || "Gagal memuat transaksi.", "error");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [search, type, walletId, month, quickRange, refreshKey, showToast]);

  const handleDelete = async (id) => {
    if (!confirm("Hapus transaksi ini secara permanen?")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus transaksi");
      showToast("Transaksi dihapus.");
      loadTransactions();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setDeletingId(null);
    }
  };

  // Hitung ringkasan bulan/filter aktif
  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    for (const tx of transactions) {
      if (tx.type === "income") {
        income += Number(tx.amount || 0);
        incomeCount += 1;
      } else if (tx.type === "expense") {
        expense += Number(tx.amount || 0);
        expenseCount += 1;
      }
    }

    const net = income - expense;
    const surplusPct = income > 0 ? Math.round((net / income) * 1000) / 10 : 0;
    return { income, expense, net, incomeCount, expenseCount, surplusPct };
  }, [transactions]);

  // Kelompokkan transaksi berdasarkan tanggal
  const groupedTransactions = useMemo(() => {
    const groups = [];
    const map = new Map();
    for (const tx of transactions) {
      const key = String(tx.transaction_date || "").slice(0, 10);
      if (!map.has(key)) {
        const entry = { key, label: getGroupLabel(key), items: [] };
        map.set(key, entry);
        groups.push(entry);
      }
      map.get(key).items.push(tx);
    }
    return groups;
  }, [transactions]);

  return (
    <AppShell
      user={user}
      onQuickAdd={() => {
        setEditingTx(null);
        setModalOpen(true);
      }}
    >
      {/* Header Judul + Pemilih Periode */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
            Arus Kas & Mutasi
          </p>
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">
            Riwayat Transaksi
          </h1>
        </div>

        <label
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-subtle)",
            color: "var(--text-secondary)",
          }}
        >
          <Calendar size={14} strokeWidth={1.75} style={{ color: "var(--accent-primary-text)" }} />
          <span>Periode:</span>
          <input
            type="month"
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              setQuickRange("month");
            }}
            className="bg-transparent outline-none font-semibold cursor-pointer"
            style={{ color: "var(--text-primary)" }}
          />
        </label>
      </div>

      {/* 3 Kartu Ringkasan */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5 mb-5">
        <div className="bento-card p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
              Total Pemasukan {quickRange === "month" ? formatMonthYearId(month) : ""}
            </span>
            <span
              className="w-7 h-7 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: "var(--badge-income-bg)",
                color: "var(--accent-primary-text)",
              }}
            >
              <ArrowDownLeft size={14} strokeWidth={2} />
            </span>
          </div>
          <div>
            <p
              className="font-display font-bold text-2xl lg:text-[28px] tabular-nums"
              style={{ color: "var(--accent-primary-text)" }}
            >
              +{formatRupiah(summary.income)}
            </p>
            <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
              {summary.incomeCount} transaksi masuk
            </p>
          </div>
        </div>

        <div className="bento-card p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
              Total Pengeluaran {quickRange === "month" ? formatMonthYearId(month) : ""}
            </span>
            <span
              className="w-7 h-7 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: "var(--badge-expense-bg)",
                color: "var(--accent-secondary)",
              }}
            >
              <ArrowUpRight size={14} strokeWidth={2} />
            </span>
          </div>
          <div>
            <p
              className="font-display font-bold text-2xl lg:text-[28px] tabular-nums"
              style={{ color: "var(--accent-secondary)" }}
            >
              -{formatRupiah(summary.expense)}
            </p>
            <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
              {summary.expenseCount} transaksi keluar
            </p>
          </div>
        </div>

        <div className="bento-card p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
              Selisih Bersih (Net Cashflow)
            </span>
            <span
              className="w-7 h-7 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: "var(--badge-tertiary-bg)",
                color: "var(--accent-tertiary)",
              }}
            >
              <TrendingUp size={14} strokeWidth={2} />
            </span>
          </div>
          <div>
            <p
              className="font-display font-bold text-2xl lg:text-[28px] tabular-nums"
              style={{ color: summary.net >= 0 ? "var(--accent-tertiary)" : "var(--accent-secondary)" }}
            >
              {summary.net >= 0 ? `+${formatRupiah(summary.net)}` : formatRupiah(summary.net)}
            </p>
            <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
              {summary.income > 0
                ? `${summary.net >= 0 ? "Surplus" : "Defisit"} ${Math.abs(summary.surplusPct)}% dari pemasukan`
                : "Belum ada pemasukan tercatat"}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Pill Bar */}
      <div className="bento-card p-4 lg:p-5 mb-5 space-y-3.5">
        <div className="relative">
          <Search
            size={16}
            strokeWidth={1.75}
            className="absolute left-4 top-1/2 -translate-y-1/2"
            style={{ color: "var(--text-muted)" }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari transaksi, merchant, atau catatan..."
            className="sakuin-input w-full pl-11 pr-4 py-2.5 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs">
          {/* Filter Tipe */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span style={{ color: "var(--text-muted)" }}>Tipe:</span>
            {[
              { id: "", label: "Semua" },
              { id: "income", label: "Masuk" },
              { id: "expense", label: "Keluar" },
              { id: "transfer", label: "Transfer" },
            ].map((item) => (
              <button
                key={item.id || "all"}
                type="button"
                onClick={() => setType(item.id)}
                className="px-3 py-1 rounded-full font-medium transition-colors"
                style={
                  type === item.id
                    ? {
                        backgroundColor: "var(--accent-primary)",
                        color: "var(--accent-primary-fg)",
                        fontWeight: 600,
                      }
                    : {
                        backgroundColor: "var(--bg-input)",
                        color: "var(--text-secondary)",
                        border: "1px solid var(--border-subtle)",
                      }
                }
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Filter Dompet */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span style={{ color: "var(--text-muted)" }}>Dompet:</span>
            <button
              type="button"
              onClick={() => setWalletId("")}
              className="px-3 py-1 rounded-full font-medium transition-colors"
              style={
                walletId === ""
                  ? {
                      backgroundColor: "var(--bg-elevated)",
                      color: "var(--text-primary)",
                      border: "1px solid var(--border-hover)",
                    }
                  : {
                      backgroundColor: "var(--bg-input)",
                      color: "var(--text-secondary)",
                      border: "1px solid var(--border-subtle)",
                    }
              }
            >
              Semua Dompet
            </button>
            {wallets.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setWalletId(String(w.id))}
                className="px-3 py-1 rounded-full font-medium transition-colors"
                style={
                  String(walletId) === String(w.id)
                    ? {
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--accent-primary-text)",
                        border: "1px solid var(--border-hover)",
                      }
                    : {
                        backgroundColor: "var(--bg-input)",
                        color: "var(--text-secondary)",
                        border: "1px solid var(--border-subtle)",
                      }
                }
              >
                {w.name}
              </button>
            ))}
          </div>

          {/* Filter Rentang Cepat */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "month", label: "Bulan Ini" },
              { id: "7days", label: "7 Hari Terakhir" },
              { id: "all", label: "Semua Waktu" },
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setQuickRange(r.id)}
                className="px-3 py-1 rounded-full font-medium transition-colors"
                style={
                  quickRange === r.id
                    ? {
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                        border: "1px solid var(--border-hover)",
                      }
                    : {
                        backgroundColor: "var(--bg-input)",
                        color: "var(--text-secondary)",
                        border: "1px solid var(--border-subtle)",
                      }
                }
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Daftar Transaksi Dikelompokkan per Tanggal */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="bento-card p-6 h-40 animate-pulse" />
          ))}
        </div>
      ) : groupedTransactions.length === 0 ? (
        <div className="bento-card p-14 text-center">
          <p className="text-base font-semibold mb-1">Tidak ada transaksi ditemukan</p>
          <p className="text-sm mb-4" style={{ color: "var(--text-muted)" }}>
            Ubah filter pencarian atau catat transaksi baru.
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingTx(null);
              setModalOpen(true);
            }}
            className="sakuin-btn-primary px-4 py-2 text-sm"
          >
            Catat Transaksi
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedTransactions.map((group) => (
            <div key={group.key} className="bento-card p-4 lg:p-6">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
                  {group.label}
                </h2>
                <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                  {group.items.length} transaksi
                </span>
              </div>

              <div className="divide-y" style={{ borderColor: "var(--border-divider)" }}>
                {group.items.map((tx) => {
                  const isIncome = tx.type === "income";
                  const isTransfer = tx.type === "transfer";
                  return (
                    <div
                      key={tx.id}
                      className="py-3.5 flex items-center justify-between gap-3"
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
                            <span>•</span>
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
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className="font-display font-semibold text-sm sm:text-base tabular-nums"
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
                            ? `+${formatRupiah(tx.amount)}`
                            : `-${formatRupiah(tx.amount)}`}
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTx(tx);
                              setModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg opacity-60 hover:opacity-100"
                            title="Edit"
                            aria-label="Edit transaksi"
                          >
                            <Pencil size={14} strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(tx.id)}
                            disabled={deletingId === tx.id}
                            className="p-1.5 rounded-lg opacity-60 hover:opacity-100 disabled:opacity-40"
                            style={{ color: "var(--accent-secondary)" }}
                            title="Hapus"
                            aria-label="Hapus transaksi"
                          >
                            <Trash2 size={14} strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={loadTransactions}
        wallets={wallets}
        categories={categories}
        initialData={editingTx}
      />
    </AppShell>
  );
}
