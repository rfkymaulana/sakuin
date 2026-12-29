"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { AppShell } from "./AppShell";
import { CategoryIcon } from "./CategoryIcon";
import { useToast } from "./ToastProvider";
import { formatRupiah } from "@/lib/format";

const WALLET_TYPES = [
  { value: "cash", label: "Tunai", icon: "Banknote" },
  { value: "bank", label: "Rekening Bank", icon: "Landmark" },
  { value: "ewallet", label: "E-Wallet", icon: "Smartphone" },
  { value: "investment", label: "Investasi", icon: "TrendingUp" },
  { value: "other", label: "Lainnya", icon: "Wallet" },
];

const WALLET_COLORS = ["#C6FF3D", "#A78BFA", "#38BDF8", "#FF5C8A", "#FB923C", "#4ADE80"];

function formatNumberInput(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  return digits ? Number(digits).toLocaleString("id-ID") : "";
}

export function WalletsClient({ user }) {
  const { showToast } = useToast();
  const [wallets, setWallets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const [name, setName] = useState("");
  const [type, setType] = useState("bank");
  const [initialDisplay, setInitialDisplay] = useState("0");
  const [color, setColor] = useState("#C6FF3D");
  const [saving, setSaving] = useState(false);

  const [refreshKey, setRefreshKey] = useState(0);

  const loadWallets = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/wallets");
        if (!res.ok) throw new Error("Gagal memuat dompet");
        const json = await res.json();
        if (active) setWallets(json.wallets || []);
      } catch (err) {
        if (active) showToast(err.message, "error");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshKey, showToast]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setType("bank");
    setInitialDisplay("0");
    setColor("#C6FF3D");
    setModalOpen(true);
  };

  const openEdit = (w) => {
    setEditing(w);
    setName(w.name);
    setType(w.type);
    setInitialDisplay(formatNumberInput(Math.round(Number(w.initial_balance || 0))) || "0");
    setColor(w.color || "#C6FF3D");
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const initialBalance = Number(String(initialDisplay || "").replace(/\D/g, "") || 0);
    const icon = WALLET_TYPES.find((t) => t.value === type)?.icon || "Wallet";

    setSaving(true);
    try {
      const url = editing ? `/api/wallets/${editing.id}` : "/api/wallets";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          type,
          initial_balance: initialBalance,
          color,
          icon,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan dompet");
      showToast(editing ? "Dompet diperbarui." : "Dompet baru ditambahkan.");
      setModalOpen(false);
      loadWallets();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (w) => {
    if (!confirm(`Hapus dompet "${w.name}"? Semua transaksi di dompet ini juga akan terhapus.`)) {
      return;
    }
    try {
      const res = await fetch(`/api/wallets/${w.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus dompet");
      showToast("Dompet dihapus.");
      loadWallets();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const totalBalance = wallets.reduce((sum, w) => sum + Number(w.current_balance || 0), 0);

  return (
    <AppShell
      user={user}
      title="Multi-Dompet"
      subtitle={`Total saldo seluruh dompet: ${formatRupiah(totalBalance)}`}
    >
      <div className="flex justify-end mb-5">
        <button
          type="button"
          onClick={openCreate}
          className="sakuin-btn-primary flex items-center gap-2 px-4 py-2.5 text-sm"
        >
          <Plus size={17} strokeWidth={2} />
          <span>Tambah Dompet</span>
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bento-card p-6 h-40 animate-pulse" />
          ))}
        </div>
      ) : wallets.length === 0 ? (
        <div className="bento-card p-12 text-center">
          <p className="text-base font-semibold mb-1">Belum ada dompet</p>
          <p className="text-sm mb-4" style={{ color: "var(--text-muted)" }}>
            Tambahkan sumber dana seperti Tunai, Rekening Bank, atau E-Wallet.
          </p>
          <button type="button" onClick={openCreate} className="sakuin-btn-primary px-4 py-2 text-sm">
            Tambah Dompet Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {wallets.map((w) => {
            const typeLabel = WALLET_TYPES.find((t) => t.value === w.type)?.label || w.type;
            return (
              <div key={w.id} className="bento-card bento-card-interactive p-5 lg:p-6 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: "var(--bg-input)",
                        border: "1px solid var(--border-subtle)",
                        color: w.color || "#C6FF3D",
                      }}
                    >
                      <CategoryIcon name={w.icon} size={20} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display font-semibold text-base truncate">{w.name}</h3>
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {typeLabel}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(w)}
                      className="p-1.5 rounded-lg opacity-60 hover:opacity-100"
                      aria-label="Edit dompet"
                    >
                      <Pencil size={15} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(w)}
                      className="p-1.5 rounded-lg opacity-60 hover:opacity-100"
                      style={{ color: "var(--accent-secondary)" }}
                      aria-label="Hapus dompet"
                    >
                      <Trash2 size={15} strokeWidth={1.75} />
                    </button>
                  </div>
                </div>

                <div className="mt-6">
                  <p className="text-[11px] uppercase tracking-wider mb-1" style={{ color: "var(--text-muted)" }}>
                    Saldo Saat Ini
                  </p>
                  <p className="font-display font-bold text-2xl tabular-nums">
                    {formatRupiah(w.current_balance)}
                  </p>
                  <p className="text-xs mt-1 tabular-nums" style={{ color: "var(--text-muted)" }}>
                    Saldo awal: {formatRupiah(w.initial_balance)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
          <div
            className="w-full max-w-md rounded-3xl p-6"
            style={{
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border-hover)",
            }}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display font-semibold text-xl">
                {editing ? "Edit Dompet" : "Tambah Dompet Baru"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5">
                <X size={20} strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                  Nama Dompet
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Mis. Bank Mandiri, GoPay, Tunai"
                  className="sakuin-input w-full px-3.5 py-2.5 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                  Jenis Sumber Dana
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="sakuin-input w-full px-3.5 py-2.5 text-sm"
                >
                  {WALLET_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                  Saldo Awal (Rp)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={initialDisplay}
                  onChange={(e) => setInitialDisplay(formatNumberInput(e.target.value) || "0")}
                  className="sakuin-input w-full px-3.5 py-2.5 text-sm font-display font-semibold tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                  Warna Aksen
                </label>
                <div className="flex items-center gap-2.5">
                  {WALLET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className="w-7 h-7 rounded-full transition-transform"
                      style={{
                        backgroundColor: c,
                        transform: color === c ? "scale(1.2)" : "scale(1)",
                        outline: color === c ? "2px solid var(--text-primary)" : "none",
                        outlineOffset: "2px",
                      }}
                      aria-label={`Pilih warna ${c}`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="sakuin-btn-secondary px-4 py-2 text-sm">
                  Batal
                </button>
                <button type="submit" disabled={saving} className="sakuin-btn-primary px-5 py-2 text-sm disabled:opacity-60">
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
