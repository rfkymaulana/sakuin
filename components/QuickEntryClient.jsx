"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  CheckCircle2,
  Zap,
  Calendar,
  AlignLeft,
} from "lucide-react";
import { AppShell } from "./AppShell";
import { CategoryIcon } from "./CategoryIcon";
import { useToast } from "./ToastProvider";
import { formatRupiah, getTodayDateString } from "@/lib/format";

function formatNumberInput(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  return digits ? Number(digits).toLocaleString("id-ID") : "";
}

function parseNumberInput(formatted) {
  const digits = String(formatted || "").replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

const QUICK_ADD_AMOUNTS = [10000, 25000, 50000, 100000];

export function QuickEntryClient({ user }) {
  const router = useRouter();
  const { showToast } = useToast();

  const [wallets, setWallets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [recentTemplates, setRecentTemplates] = useState([]);
  const [netBalance, setNetBalance] = useState(0);

  const [type, setType] = useState("expense");
  const [amountDisplay, setAmountDisplay] = useState("");
  const [walletId, setWalletId] = useState("");
  const [toWalletId, setToWalletId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [date, setDate] = useState(getTodayDateString());
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [wRes, cRes, txRes] = await Promise.all([
          fetch("/api/wallets"),
          fetch("/api/categories"),
          fetch("/api/transactions?limit=5"),
        ]);
        if (!active) return;
        const wJson = wRes.ok ? await wRes.json() : { wallets: [] };
        const cJson = cRes.ok ? await cRes.json() : { categories: [] };
        const txJson = txRes.ok ? await txRes.json() : { transactions: [] };

        const wList = wJson.wallets || [];
        const cList = cJson.categories || [];
        setWallets(wList);
        setCategories(cList);
        setNetBalance(wList.reduce((s, w) => s + Number(w.current_balance || 0), 0));

        if (wList[0]) setWalletId(String(wList[0].id));
        if (wList[1]) setToWalletId(String(wList[1].id));
        const firstExp = cList.find((c) => c.type === "expense");
        if (firstExp) setCategoryId(String(firstExp.id));

        setRecentTemplates((txJson.transactions || []).filter((t) => t.type !== "transfer").slice(0, 3));
      } catch {
        // Abaikan error awal
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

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

  const handleQuickAddAmount = (delta) => {
    const current = parseNumberInput(amountDisplay);
    setAmountDisplay(formatNumberInput(current + delta));
  };

  const applyTemplate = (tpl) => {
    setType(tpl.type);
    setAmountDisplay(formatNumberInput(Math.round(Number(tpl.amount || 0))));
    setWalletId(String(tpl.wallet_id));
    if (tpl.category_id) setCategoryId(String(tpl.category_id));
    setNote(tpl.note || tpl.category_name || "");
    showToast(`Template "${tpl.note || tpl.category_name}" diterapkan.`);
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
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          amount,
          wallet_id: Number(walletId),
          to_wallet_id: type === "transfer" ? Number(toWalletId) : null,
          category_id: type === "transfer" ? null : Number(categoryId),
          transaction_date: date,
          note: note.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Gagal menyimpan transaksi.", "error");
        return;
      }
      showToast("Transaksi berhasil dicatat!");
      router.push("/");
      router.refresh();
    } catch {
      showToast("Gagal terhubung ke server.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  // Hitung dampak ke estimasi harian
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const remainingDays = Math.max(1, daysInMonth - now.getDate() + 1);
  const dailyBefore = Math.max(0, Math.floor(netBalance / remainingDays));
  const amountNum = parseNumberInput(amountDisplay);
  const dailyAfter =
    type === "expense"
      ? Math.max(0, dailyBefore - amountNum)
      : type === "income"
      ? dailyBefore + Math.floor(amountNum / remainingDays)
      : dailyBefore;
  const remainingPct =
    dailyBefore > 0 ? Math.max(0, Math.min(100, Math.round((dailyAfter / dailyBefore) * 100))) : 100;

  return (
    <AppShell user={user}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Kolom Kiri (8 col): Form Catat Transaksi */}
        <form onSubmit={handleSubmit} className="bento-card p-5 lg:p-7 lg:col-span-8 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="font-display font-bold text-xl sm:text-2xl">Catat Transaksi</h1>
              <p className="text-xs sm:text-sm mt-0.5" style={{ color: "var(--text-secondary)" }}>
                Catat biar nggak lupa duitnya lari ke mana
              </p>
            </div>
            <span
              className="px-3 py-1 rounded-full text-[11px] font-medium"
              style={{
                backgroundColor: "var(--bg-input)",
                border: "1px solid var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
            >
              Quick Entry
            </span>
          </div>

          {/* Selector Tipe */}
          <div
            className="grid grid-cols-3 gap-2 p-1 rounded-2xl"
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
                  <Icon size={15} strokeWidth={2} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Nominal Besar */}
          <div>
            <div
              className="p-4 sm:p-5 rounded-2xl"
              style={{
                backgroundColor: "var(--bg-input)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-muted)" }}>
                Nominal
              </label>
              <div className="flex items-baseline gap-2.5">
                <span className="font-display font-bold text-xl" style={{ color: "var(--text-muted)" }}>
                  Rp
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={amountDisplay}
                  onChange={(e) => setAmountDisplay(formatNumberInput(e.target.value))}
                  placeholder="0"
                  className="w-full bg-transparent outline-none font-display font-bold text-3xl sm:text-4xl tabular-nums"
                  required
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span className="text-xs mr-1" style={{ color: "var(--text-muted)" }}>
                Tambah cepat:
              </span>
              {QUICK_ADD_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => handleQuickAddAmount(amt)}
                  className="px-3 py-1 rounded-full text-xs font-medium transition-colors hover:opacity-80"
                  style={{
                    backgroundColor: "var(--bg-input)",
                    border: "1px solid var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }}
                >
                  +{amt / 1000}rb
                </button>
              ))}
            </div>
          </div>

          {/* Pilih Kategori (grid pill) */}
          {type !== "transfer" && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                  Pilih Kategori
                </span>
                <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  {filteredCategories.length} kategori
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {filteredCategories.map((c) => {
                  const selected = String(categoryId) === String(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategoryId(String(c.id))}
                      className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium text-left transition-all"
                      style={
                        selected
                          ? {
                              backgroundColor: "var(--badge-income-bg)",
                              border: "1px solid var(--accent-primary)",
                              color: "var(--accent-primary-text)",
                            }
                          : {
                              backgroundColor: "var(--bg-input)",
                              border: "1px solid var(--border-subtle)",
                              color: "var(--text-secondary)",
                            }
                      }
                    >
                      <CategoryIcon name={c.icon} size={15} />
                      <span className="truncate">{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pilih Dompet / E-Wallet */}
          <div>
            <span className="block text-xs font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
              {type === "transfer" ? "Dari Dompet" : "Dompet / E-Wallet"}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {wallets.map((w) => {
                const selected = String(walletId) === String(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setWalletId(String(w.id))}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs transition-all"
                    style={
                      selected
                        ? {
                            backgroundColor: "var(--badge-income-bg)",
                            border: "1px solid var(--accent-primary)",
                            color: "var(--text-primary)",
                          }
                        : {
                            backgroundColor: "var(--bg-input)",
                            border: "1px solid var(--border-subtle)",
                            color: "var(--text-secondary)",
                          }
                    }
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: selected ? "var(--accent-primary)" : w.color || "#71717A" }}
                      />
                      <span className="font-semibold truncate">{w.name}</span>
                    </div>
                    <span className="font-display tabular-nums shrink-0" style={{ color: "var(--text-muted)" }}>
                      {formatRupiah(w.current_balance, { compact: true })}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {type === "transfer" && (
            <div>
              <span className="block text-xs font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                Ke Dompet Tujuan
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {wallets
                  .filter((w) => String(w.id) !== String(walletId))
                  .map((w) => {
                    const selected = String(toWalletId) === String(w.id);
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setToWalletId(String(w.id))}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs transition-all"
                        style={
                          selected
                            ? {
                                backgroundColor: "var(--badge-tertiary-bg)",
                                border: "1px solid var(--accent-tertiary)",
                                color: "var(--text-primary)",
                              }
                            : {
                                backgroundColor: "var(--bg-input)",
                                border: "1px solid var(--border-subtle)",
                                color: "var(--text-secondary)",
                              }
                        }
                      >
                        <span className="font-semibold truncate">{w.name}</span>
                        <span className="font-display tabular-nums shrink-0" style={{ color: "var(--text-muted)" }}>
                          {formatRupiah(w.current_balance, { compact: true })}
                        </span>
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Catatan & Tanggal */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Catatan / Merchant
              </label>
              <div className="relative">
                <AlignLeft
                  size={15}
                  strokeWidth={1.75}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: "var(--text-muted)" }}
                />
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={255}
                  placeholder="Mis. Kopi Kenangan - Oat Latte"
                  className="sakuin-input w-full pl-10 pr-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Tanggal
              </label>
              <div className="relative">
                <Calendar
                  size={15}
                  strokeWidth={1.75}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: "var(--text-muted)" }}
                />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="sakuin-input w-full pl-10 pr-3.5 py-2.5 text-sm"
                  required
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="sakuin-btn-primary w-full py-3.5 px-5 text-sm flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <CheckCircle2 size={17} strokeWidth={2} />
            <span>{submitting ? "Menyimpan..." : "Simpan Transaksi"}</span>
          </button>
        </form>

        {/* Kolom Kanan (4 col): Template Cepat & Dampak ke Sisa Jajan */}
        <div className="lg:col-span-4 space-y-5">
          {/* Template Cepat */}
          <div className="bento-card p-5 lg:p-6">
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display font-semibold text-base">Template Cepat</h2>
                <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                  1-klik langsung isi otomatis
                </p>
              </div>
              <Zap size={16} strokeWidth={1.75} style={{ color: "var(--accent-primary-text)" }} />
            </div>

            {recentTemplates.length === 0 ? (
              <p className="text-xs py-6 text-center" style={{ color: "var(--text-muted)" }}>
                Catat transaksi pertamamu agar muncul sebagai template cepat di sini.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className="w-full p-3 rounded-2xl flex items-center justify-between gap-3 text-left transition-colors hover:opacity-90"
                    style={{
                      backgroundColor: "var(--bg-input)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: "var(--bg-elevated)",
                          color: tpl.category_color || "var(--accent-primary-text)",
                        }}
                      >
                        <CategoryIcon name={tpl.category_icon} size={15} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">
                          {tpl.note || tpl.category_name || "Transaksi"}
                        </p>
                        <p className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                          {tpl.wallet_name} • {tpl.category_name}
                        </p>
                      </div>
                    </div>
                    <span className="font-display font-semibold text-xs tabular-nums shrink-0">
                      {formatRupiah(tpl.amount)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Dampak ke Sisa Jajan */}
          <div className="bento-card p-5 lg:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-base">Dampak ke Estimasi Harian</h2>
              <span
                className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                style={{
                  backgroundColor:
                    dailyAfter > 0 ? "var(--badge-income-bg)" : "var(--badge-expense-bg)",
                  color:
                    dailyAfter > 0 ? "var(--accent-primary-text)" : "var(--accent-secondary)",
                }}
              >
                {dailyAfter > 0 ? "Aman" : "Waspada"}
              </span>
            </div>

            <div
              className="p-4 rounded-2xl flex items-center justify-between gap-3"
              style={{
                backgroundColor: "var(--bg-input)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div>
                <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  Sebelum
                </p>
                <p className="font-display font-semibold text-base tabular-nums">
                  {formatRupiah(dailyBefore)}
                </p>
              </div>
              <span style={{ color: "var(--text-muted)" }}>→</span>
              <div className="text-right">
                <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  Sesudah
                </p>
                <p
                  className="font-display font-bold text-base tabular-nums"
                  style={{
                    color:
                      type === "expense" && dailyAfter === 0
                        ? "var(--accent-secondary)"
                        : "var(--accent-primary-text)",
                  }}
                >
                  {formatRupiah(dailyAfter)}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span style={{ color: "var(--text-muted)" }}>Sisa limit harian</span>
                <span className="font-semibold tabular-nums">{remainingPct}% tersisa</span>
              </div>
              <div
                className="w-full h-2 rounded-full overflow-hidden"
                style={{ backgroundColor: "var(--bg-input)" }}
              >
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${remainingPct}%`,
                    backgroundColor:
                      remainingPct < 25 ? "var(--accent-secondary)" : "var(--accent-primary)",
                  }}
                />
              </div>
              <p className="text-xs leading-relaxed pt-1" style={{ color: "var(--text-muted)" }}>
                {dailyAfter > 0
                  ? "Masih aman untuk kebutuhan harian tanpa mengganggu target bulanan."
                  : "Nominal ini melebihi estimasi harian Anda hari ini."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
