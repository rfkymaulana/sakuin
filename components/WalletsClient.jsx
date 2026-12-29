"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, X, Wallet, PiggyBank, Layers } from "lucide-react";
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
      showToast(editing ? "Kantong diperbarui." : "Kantong baru ditambahkan.");
      setModalOpen(false);
      loadWallets();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (w) => {
    if (!confirm(`Hapus kantong "${w.name}"? Semua transaksi di kantong ini juga akan terhapus.`)) {
      return;
    }
    try {
      const res = await fetch(`/api/wallets/${w.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus kantong");
      showToast("Kantong dihapus.");
      loadWallets();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const totalBalance = wallets.reduce((sum, w) => sum + Number(w.current_balance || 0), 0);
  const bankCount = wallets.filter((w) => w.type === "bank").length;
  const ewalletCount = wallets.filter((w) => w.type === "ewallet").length;

  return (
    <AppShell user={user}>
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">
            Kantong & Dompet
          </h1>
          <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            Atur sumber dana Tunai, Rekening Bank, E-Wallet, & Tabungan
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="sakuin-btn-primary !rounded-full flex items-center gap-2 px-4 py-2.5 text-sm"
        >
          <Plus size={16} strokeWidth={2.2} />
          <span>Buat Kantong Baru</span>
        </button>
      </div>

      {/* 3 Kartu Ringkasan */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5 mb-5">
        <div className="bento-card p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              TOTAL SALDO DI KANTONG
            </span>
            <Wallet size={16} strokeWidth={1.75} style={{ color: "var(--text-secondary)" }} />
          </div>
          <div>
            <p className="font-display font-bold text-2xl lg:text-[28px] tabular-nums">
              {formatRupiah(totalBalance)}
            </p>
            <span
              className="inline-flex items-center mt-2 px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
              style={{
                backgroundColor: "var(--badge-income-bg)",
                color: "var(--accent-primary-text)",
              }}
            >
              Terhitung otomatis dari transaksi
            </span>
          </div>
        </div>

        <div className="bento-card p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              KANTONG AKTIF
            </span>
            <PiggyBank size={16} strokeWidth={1.75} style={{ color: "var(--text-secondary)" }} />
          </div>
          <div>
            <p className="font-display font-bold text-2xl lg:text-[28px] tabular-nums">
              {wallets.length} Kantong
            </p>
            <span
              className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-0.5 rounded-full text-[11px] font-medium"
              style={{
                backgroundColor: "var(--bg-input)",
                color: "var(--text-secondary)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "var(--accent-primary)" }} />
              Siap untuk transaksi & transfer
            </span>
          </div>
        </div>

        <div className="bento-card p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              KOMPOSISI AKUN
            </span>
            <Layers size={16} strokeWidth={1.75} style={{ color: "var(--accent-tertiary)" }} />
          </div>
          <div>
            <p className="font-display font-bold text-xl lg:text-2xl tabular-nums">
              {bankCount} Bank • {ewalletCount} E-Wallet
            </p>
            <span
              className="inline-flex items-center mt-2 px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
              style={{
                backgroundColor: "var(--badge-tertiary-bg)",
                color: "var(--accent-tertiary)",
              }}
            >
              Multi-dompet tersinkronisasi
            </span>
          </div>
        </div>
      </div>

      {/* Grid Kartu Kantong */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bento-card p-6 h-44 animate-pulse" />
          ))}
        </div>
      ) : wallets.length === 0 ? (
        <div className="bento-card p-12 text-center">
          <p className="text-base font-semibold mb-1">Belum ada kantong atau dompet</p>
          <p className="text-sm mb-4" style={{ color: "var(--text-muted)" }}>
            Tambahkan sumber dana seperti Tunai, Rekening Bank, atau E-Wallet.
          </p>
          <button type="button" onClick={openCreate} className="sakuin-btn-primary px-4 py-2 text-sm">
            Buat Kantong Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {wallets.map((w) => {
            const typeLabel = WALLET_TYPES.find((t) => t.value === w.type)?.label || w.type;
            const sharePct =
              totalBalance > 0
                ? Math.max(0, Math.min(100, Math.round((Number(w.current_balance || 0) / totalBalance) * 100)))
                : 0;

            return (
              <div key={w.id} className="bento-card bento-card-interactive p-5 lg:p-6 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: "var(--bg-input)",
                        border: "1px solid var(--border-subtle)",
                        color: w.color || "#C6FF3D",
                      }}
                    >
                      <CategoryIcon name={w.icon} size={19} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display font-semibold text-base truncate">{w.name}</h3>
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {typeLabel}
                      </p>
                    </div>
                  </div>

                  <span
                    className="font-display font-bold text-sm tabular-nums"
                    style={{ color: w.color || "var(--accent-tertiary)" }}
                  >
                    {sharePct}%
                  </span>
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-2">
                    <p className="font-display font-bold text-2xl tabular-nums">
                      {formatRupiah(w.current_balance)}
                    </p>
                    <span className="text-[11px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                      Awal {formatRupiah(w.initial_balance, { compact: true })}
                    </span>
                  </div>

                  <div
                    className="w-full h-2 rounded-full overflow-hidden"
                    style={{ backgroundColor: "var(--bg-input)" }}
                  >
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${sharePct}%`,
                        backgroundColor: w.color || "var(--accent-tertiary)",
                      }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                    Porsi {sharePct}% dari total saldo
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(w)}
                      className="sakuin-btn-secondary !rounded-full px-3 py-1 text-xs inline-flex items-center gap-1"
                    >
                      <Pencil size={12} strokeWidth={1.75} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(w)}
                      className="p-1.5 rounded-full opacity-60 hover:opacity-100"
                      style={{ color: "var(--accent-secondary)" }}
                      aria-label="Hapus kantong"
                    >
                      <Trash2 size={14} strokeWidth={1.75} />
                    </button>
                  </div>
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
                {editing ? "Edit Kantong" : "Buat Kantong Baru"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5">
                <X size={20} strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                  Nama Kantong / Dompet
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Mis. Bank Mandiri, GoPay, Dana Darurat"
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
