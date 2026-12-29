"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Pencil,
  Trash2,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import { AppShell } from "./AppShell";
import { TransactionModal } from "./TransactionModal";
import { CategoryIcon } from "./CategoryIcon";
import { useToast } from "./ToastProvider";
import { formatRupiah, formatDateId } from "@/lib/format";

export function TransactionsClient({ user }) {
  const { showToast } = useToast();
  const [transactions, setTransactions] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [walletId, setWalletId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [month, setMonth] = useState("");
  const [page, setPage] = useState(1);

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
        params.set("page", String(page));
        params.set("limit", "15");
        if (search.trim()) params.set("search", search.trim());
        if (type) params.set("type", type);
        if (walletId) params.set("walletId", walletId);
        if (categoryId) params.set("categoryId", categoryId);
        if (month) params.set("month", month);

        const res = await fetch(`/api/transactions?${params.toString()}`);
        if (!res.ok) throw new Error("Gagal memuat transaksi");
        const json = await res.json();
        if (active) {
          setTransactions(json.transactions || []);
          setPagination(json.pagination || { page: 1, totalPages: 1, total: 0 });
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
  }, [page, search, type, walletId, categoryId, month, refreshKey, showToast]);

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

  const resetFilters = () => {
    setSearch("");
    setType("");
    setWalletId("");
    setCategoryId("");
    setMonth("");
    setPage(1);
  };

  return (
    <AppShell
      user={user}
      title="Riwayat Transaksi"
      subtitle={`Total ${pagination.total} transaksi tercatat`}
      onQuickAdd={() => {
        setEditingTx(null);
        setModalOpen(true);
      }}
    >
      {/* Filter Bar */}
      <div className="bento-card p-4 lg:p-5 mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search
              size={16}
              strokeWidth={1.75}
              className="absolute left-3.5 top-1/2 -translate-y-1/2"
              style={{ color: "var(--text-muted)" }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari catatan, kategori, dompet..."
              className="sakuin-input w-full pl-10 pr-3 py-2 text-sm"
            />
          </div>

          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setPage(1);
            }}
            className="sakuin-input px-3 py-2 text-sm"
          >
            <option value="">Semua Tipe</option>
            <option value="expense">Pengeluaran</option>
            <option value="income">Pemasukan</option>
            <option value="transfer">Transfer</option>
          </select>

          <select
            value={walletId}
            onChange={(e) => {
              setWalletId(e.target.value);
              setPage(1);
            }}
            className="sakuin-input px-3 py-2 text-sm"
          >
            <option value="">Semua Dompet</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>

          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
            className="sakuin-input px-3 py-2 text-sm"
          >
            <option value="">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.type === "income" ? "Masuk" : "Keluar"})
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <input
              type="month"
              value={month}
              onChange={(e) => {
                setMonth(e.target.value);
                setPage(1);
              }}
              className="sakuin-input flex-1 px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={resetFilters}
              className="sakuin-btn-secondary p-2"
              title="Reset Filter"
              aria-label="Reset Filter"
            >
              <RotateCcw size={16} strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>

      {/* Daftar Transaksi */}
      <div className="bento-card p-4 lg:p-6">
        {loading ? (
          <div className="space-y-3 py-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-14 rounded-xl animate-pulse"
                style={{ backgroundColor: "var(--bg-elevated)" }}
              />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <div className="py-14 text-center">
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
          <div className="divide-y" style={{ borderColor: "var(--border-divider)" }}>
            {transactions.map((tx) => {
              const isIncome = tx.type === "income";
              const isTransfer = tx.type === "transfer";
              return (
                <div
                  key={tx.id}
                  className="py-3.5 flex items-center justify-between gap-3"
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

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className="font-display font-semibold text-sm sm:text-base tabular-nums"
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

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTx(tx);
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg opacity-70 hover:opacity-100"
                        title="Edit"
                        aria-label="Edit transaksi"
                      >
                        <Pencil size={15} strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(tx.id)}
                        disabled={deletingId === tx.id}
                        className="p-1.5 rounded-lg opacity-70 hover:opacity-100 disabled:opacity-40"
                        style={{ color: "var(--accent-secondary)" }}
                        title="Hapus"
                        aria-label="Hapus transaksi"
                      >
                        <Trash2 size={15} strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div
            className="flex items-center justify-between pt-4 mt-4"
            style={{ borderTop: "1px solid var(--border-divider)" }}
          >
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Halaman {pagination.page} dari {pagination.totalPages}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="sakuin-btn-secondary p-2 disabled:opacity-40"
                aria-label="Sebelumnya"
              >
                <ChevronLeft size={16} strokeWidth={1.75} />
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="sakuin-btn-secondary p-2 disabled:opacity-40"
                aria-label="Berikutnya"
              >
                <ChevronRight size={16} strokeWidth={1.75} />
              </button>
            </div>
          </div>
        )}
      </div>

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
