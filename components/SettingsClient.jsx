"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  Upload,
  Sparkles,
  Trash2,
  Plus,
  Sun,
  Moon,
  LogOut,
  AlertTriangle,
} from "lucide-react";
import { AppShell } from "./AppShell";
import { CategoryIcon } from "./CategoryIcon";
import { useTheme } from "./ThemeProvider";
import { useToast } from "./ToastProvider";

export function SettingsClient({ user }) {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [categories, setCategories] = useState([]);
  const [catName, setCatName] = useState("");
  const [catType, setCatType] = useState("expense");
  const [catColor, setCatColor] = useState("#A78BFA");
  const [busy, setBusy] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const [refreshKey, setRefreshKey] = useState(0);

  const loadCategories = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/categories");
        if (res.ok && active) {
          const json = await res.json();
          setCategories(json.categories || []);
        }
      } catch {
        // Abaikan
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: catName.trim(),
          type: catType,
          icon: "Tag",
          color: catColor,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menambah kategori");
      showToast("Kategori baru ditambahkan.");
      setCatName("");
      loadCategories();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!confirm("Hapus kategori ini?")) return;
    try {
      const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus kategori");
      showToast("Kategori dihapus.");
      loadCategories();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleImportJson = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!confirm("Import JSON akan menggantikan seluruh data dompet, kategori, transaksi, dan anggaran akun Anda saat ini. Lanjutkan?")) {
      e.target.value = "";
      return;
    }

    setBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch("/api/backup/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mengimpor backup");
      showToast("Backup JSON berhasil diimpor!");
      loadCategories();
    } catch (err) {
      showToast(err.message || "File JSON tidak valid.", "error");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  };

  const handleSeedDemo = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/demo/seed", { method: "POST" });
      if (!res.ok) throw new Error("Gagal memuat data contoh");
      showToast("Data contoh berhasil ditambahkan.");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const handleResetData = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/demo/reset", { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal mereset data");
      showToast("Seluruh data akun berhasil direset.");
      setConfirmResetOpen(false);
      loadCategories();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <AppShell
      user={user}
      title="Data, Kategori & Akun"
      subtitle="Kelola backup, kategori kustom, preferensi tema, dan sesi akun"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Backup & Manajemen Data */}
        <div className="bento-card p-5 lg:p-6 lg:col-span-6 space-y-5">
          <div>
            <h2 className="font-display font-semibold text-lg">Backup & Ekspor Data</h2>
            <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
              Unduh salinan data keuangan Anda dalam format JSON (backup penuh) atau CSV (transaksi).
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href="/api/backup/export?format=json"
              className="sakuin-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
            >
              <Download size={16} strokeWidth={1.75} />
              <span>Export JSON</span>
            </a>

            <a
              href="/api/backup/export?format=csv"
              className="sakuin-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
            >
              <Download size={16} strokeWidth={1.75} />
              <span>Export CSV</span>
            </a>

            <button
              type="button"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
              className="sakuin-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
            >
              <Upload size={16} strokeWidth={1.75} />
              <span>Import JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportJson}
              className="hidden"
            />
          </div>

          <div className="pt-4 space-y-3" style={{ borderTop: "1px solid var(--border-divider)" }}>
            <h3 className="font-display font-semibold text-sm">Data Contoh & Reset</h3>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={handleSeedDemo}
                className="sakuin-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-xs"
              >
                <Sparkles size={15} strokeWidth={1.75} style={{ color: "var(--accent-primary-text)" }} />
                <span>Muat Data Contoh</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmResetOpen(true)}
                className="sakuin-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-xs"
                style={{ color: "var(--accent-secondary)" }}
              >
                <Trash2 size={15} strokeWidth={1.75} />
                <span>Reset Semua Data</span>
              </button>
            </div>
          </div>
        </div>

        {/* Profil & Tema */}
        <div className="bento-card p-5 lg:p-6 lg:col-span-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="font-display font-semibold text-lg mb-4">Profil & Tampilan</h2>
            <div
              className="p-4 rounded-2xl space-y-1"
              style={{
                backgroundColor: "var(--bg-input)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <p className="font-semibold text-base">{user?.name}</p>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                {user?.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4" style={{ borderTop: "1px solid var(--border-divider)" }}>
            <button
              type="button"
              onClick={toggleTheme}
              className="sakuin-btn-secondary flex items-center gap-2 px-4 py-2.5 text-sm"
            >
              {theme === "dark" ? <Sun size={16} strokeWidth={1.75} /> : <Moon size={16} strokeWidth={1.75} />}
              <span>Mode {theme === "dark" ? "Terang" : "Gelap"}</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="sakuin-btn-secondary flex items-center gap-2 px-4 py-2.5 text-sm"
              style={{ color: "var(--accent-secondary)" }}
            >
              <LogOut size={16} strokeWidth={1.75} />
              <span>Keluar dari Akun</span>
            </button>
          </div>
        </div>

        {/* Kelola Kategori */}
        <div className="bento-card p-5 lg:p-6 lg:col-span-12">
          <h2 className="font-display font-semibold text-lg mb-4">Kelola Kategori</h2>

          <form onSubmit={handleAddCategory} className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-6">
            <input
              type="text"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Nama kategori baru"
              className="sakuin-input px-3.5 py-2 text-sm sm:col-span-2"
              required
            />
            <select
              value={catType}
              onChange={(e) => setCatType(e.target.value)}
              className="sakuin-input px-3.5 py-2 text-sm"
            >
              <option value="expense">Pengeluaran</option>
              <option value="income">Pemasukan</option>
            </select>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={catColor}
                onChange={(e) => setCatColor(e.target.value)}
                className="w-10 h-9 rounded-lg cursor-pointer bg-transparent border-0"
                title="Warna kategori"
              />
              <button
                type="submit"
                disabled={busy}
                className="sakuin-btn-primary flex-1 py-2 px-3 text-sm flex items-center justify-center gap-1.5"
              >
                <Plus size={16} strokeWidth={2} />
                <span>Tambah</span>
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {categories.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl"
                style={{
                  backgroundColor: "var(--bg-input)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CategoryIcon name={c.icon} size={16} style={{ color: c.color }} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{c.name}</p>
                    <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {c.type === "income" ? "Pemasukan" : "Pengeluaran"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(c.id)}
                  className="p-1.5 opacity-60 hover:opacity-100"
                  style={{ color: "var(--accent-secondary)" }}
                  aria-label="Hapus kategori"
                >
                  <Trash2 size={14} strokeWidth={1.75} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal Konfirmasi Reset */}
      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
          <div
            className="w-full max-w-md rounded-3xl p-6"
            style={{
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border-hover)",
            }}
          >
            <div className="flex items-center gap-3 mb-3">
              <AlertTriangle size={22} strokeWidth={1.75} style={{ color: "var(--accent-secondary)" }} />
              <h3 className="font-display font-semibold text-lg">Reset Semua Data?</h3>
            </div>
            <p className="text-sm mb-6" style={{ color: "var(--text-secondary)" }}>
              Tindakan ini akan menghapus seluruh transaksi, anggaran, dan dompet kustom Anda, lalu mengembalikan kategori & dompet bawaan. Data yang dihapus tidak dapat dikembalikan.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="sakuin-btn-secondary px-4 py-2 text-sm"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleResetData}
                className="px-4 py-2 rounded-xl text-sm font-semibold"
                style={{
                  backgroundColor: "var(--accent-secondary)",
                  color: "#09090B",
                }}
              >
                {busy ? "Mereset..." : "Ya, Reset Semua"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
