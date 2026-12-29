"use client";

import { useState } from "react";
import { X, ArrowDownLeft, ArrowUpRight, ArrowLeftRight } from "lucide-react";
import { useToast } from "./ToastProvider";
import { getTodayDateString } from "@/lib/format";

function formatNumberInput(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  return Number(digits).toLocaleString("id-ID");
}

function parseNumberInput(formatted) {
  const digits = String(formatted || "").replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

function TransactionModalBody({ onClose, onSuccess, wallets, categories, initialData }) {
  const { showToast } = useToast();
  const initialType = initialData?.type || "expense";
  const firstCat = categories.find((c) => c.type === initialType);

  const [type, setType] = useState(initialType);
  const [amountDisplay, setAmountDisplay] = useState(
    initialData ? formatNumberInput(Math.round(Number(initialData.amount || 0))) : ""
  );
  const [walletId, setWalletId] = useState(
    initialData?.wallet_id ? String(initialData.wallet_id) : wallets[0]?.id ? String(wallets[0].id) : ""
  );
  const [toWalletId, setToWalletId] = useState(
    initialData?.to_wallet_id
      ? String(initialData.to_wallet_id)
      : wallets[1]?.id
      ? String(wallets[1].id)
      : ""
  );
  const [categoryId, setCategoryId] = useState(
    initialData?.category_id
      ? String(initialData.category_id)
      : firstCat?.id
      ? String(firstCat.id)
      : ""
  );
  const [date, setDate] = useState(
    initialData?.transaction_date
      ? String(initialData.transaction_date).slice(0, 10)
      : getTodayDateString()
  );
  const [note, setNote] = useState(initialData?.note || "");
  const [submitting, setSubmitting] = useState(false);

  const filteredCategories = categories.filter((c) => c.type === type);

  const handleTypeChange = (nextType) => {
    setType(nextType);
    if (nextType !== "transfer") {
      const cat = categories.find((c) => c.type === nextType);
      setCategoryId(cat?.id ? String(cat.id) : "");
    } else if (!toWalletId || toWalletId === walletId) {
      const other = wallets.find((w) => String(w.id) !== String(walletId));
      setToWalletId(other?.id ? String(other.id) : "");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amount = parseNumberInput(amountDisplay);
    if (!amount || amount <= 0) {
      showToast("Masukkan nominal transaksi yang valid.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        type,
        amount,
        wallet_id: Number(walletId),
        to_wallet_id: type === "transfer" ? Number(toWalletId) : null,
        category_id: type === "transfer" ? null : Number(categoryId),
        transaction_date: date,
        note: note.trim() || null,
      };

      const url = initialData ? `/api/transactions/${initialData.id}` : "/api/transactions";
      const method = initialData ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal menyimpan transaksi.", "error");
        return;
      }

      showToast(initialData ? "Transaksi diperbarui." : "Transaksi berhasil dicatat.");
      onSuccess?.();
      onClose();
    } catch {
      showToast("Terjadi kesalahan jaringan.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
      <div
        className="w-full max-w-lg rounded-3xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        style={{
          backgroundColor: "var(--bg-elevated)",
          border: "1px solid var(--border-hover)",
        }}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display font-semibold text-xl">
            {initialData ? "Edit Transaksi" : "Catat Transaksi Baru"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:opacity-80"
            style={{ color: "var(--text-secondary)" }}
            aria-label="Tutup modal"
          >
            <X size={20} strokeWidth={1.75} />
          </button>
        </div>

        <div
          className="grid grid-cols-3 gap-2 p-1 rounded-2xl mb-5"
          style={{
            backgroundColor: "var(--bg-input)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          {[
            { id: "expense", label: "Pengeluaran", icon: ArrowUpRight, activeColor: "var(--accent-secondary)" },
            { id: "income", label: "Pemasukan", icon: ArrowDownLeft, activeColor: "var(--accent-primary-text)" },
            { id: "transfer", label: "Transfer", icon: ArrowLeftRight, activeColor: "var(--accent-tertiary)" },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = type === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTypeChange(tab.id)}
                className="flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs sm:text-sm font-semibold transition-all"
                style={
                  active
                    ? {
                        backgroundColor: "var(--bg-elevated)",
                        color: tab.activeColor,
                        border: "1px solid var(--border-hover)",
                      }
                    : { color: "var(--text-muted)" }
                }
              >
                <Icon size={16} strokeWidth={1.75} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
              Nominal (Rupiah)
            </label>
            <div className="relative">
              <span
                className="absolute left-4 top-1/2 -translate-y-1/2 font-display font-semibold text-lg"
                style={{ color: "var(--text-muted)" }}
              >
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={amountDisplay}
                onChange={(e) => setAmountDisplay(formatNumberInput(e.target.value))}
                placeholder="0"
                className="sakuin-input w-full pl-12 pr-4 py-3 font-display font-bold text-2xl tabular-nums"
                required
              />
            </div>
          </div>

          <div className={type === "transfer" ? "grid grid-cols-1 sm:grid-cols-2 gap-3" : ""}>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                {type === "transfer" ? "Dari Dompet" : "Dompet / Sumber Dana"}
              </label>
              <select
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="sakuin-input w-full px-3.5 py-2.5 text-sm"
                required
              >
                <option value="" disabled>
                  Pilih dompet
                </option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>

            {type === "transfer" && (
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                  Ke Dompet Tujuan
                </label>
                <select
                  value={toWalletId}
                  onChange={(e) => setToWalletId(e.target.value)}
                  className="sakuin-input w-full px-3.5 py-2.5 text-sm"
                  required
                >
                  <option value="" disabled>
                    Pilih tujuan
                  </option>
                  {wallets
                    .filter((w) => String(w.id) !== String(walletId))
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                </select>
              </div>
            )}
          </div>

          {type !== "transfer" && (
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Kategori
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="sakuin-input w-full px-3.5 py-2.5 text-sm"
                required
              >
                <option value="" disabled>
                  Pilih kategori
                </option>
                {filteredCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Tanggal
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="sakuin-input w-full px-3.5 py-2.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Catatan (Opsional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={255}
                placeholder="Mis. Kopi pagi, bayar listrik"
                className="sakuin-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="sakuin-btn-secondary px-4 py-2.5 text-sm">
              Batal
            </button>
            <button type="submit" disabled={submitting} className="sakuin-btn-primary px-5 py-2.5 text-sm disabled:opacity-60">
              {submitting ? "Menyimpan..." : initialData ? "Simpan Perubahan" : "Simpan Transaksi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function TransactionModal({
  isOpen,
  onClose,
  onSuccess,
  wallets = [],
  categories = [],
  initialData = null,
}) {
  if (!isOpen) return null;
  const key = initialData ? `edit-${initialData.id}` : `new-${wallets.length}-${categories.length}`;
  return (
    <TransactionModalBody
      key={key}
      onClose={onClose}
      onSuccess={onSuccess}
      wallets={wallets}
      categories={categories}
      initialData={initialData}
    />
  );
}
