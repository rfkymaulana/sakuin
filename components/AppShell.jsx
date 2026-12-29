"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ArrowLeftRight,
  PieChart,
  Target,
  Wallet,
  Settings,
  Sun,
  Moon,
  LogOut,
  Plus,
} from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { useToast } from "./ToastProvider";

const NAV_ITEMS = [
  { href: "/", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/transaksi", label: "Transaksi", icon: ArrowLeftRight },
  { href: "/analitik", label: "Analitik", icon: PieChart },
  { href: "/anggaran", label: "Anggaran", icon: Target },
  { href: "/dompet", label: "Dompet", icon: Wallet },
  { href: "/pengaturan", label: "Data & Akun", icon: Settings },
];

export function AppShell({ user, title, subtitle, onQuickAdd, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      showToast("Berhasil keluar dari akun.");
      router.push("/login");
      router.refresh();
    } catch {
      showToast("Gagal keluar dari akun.", "error");
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 px-5 py-6 justify-between"
        style={{
          backgroundColor: "var(--bg-card)",
          borderRight: "1px solid var(--border-subtle)",
        }}
      >
        <div className="space-y-8">
          <Link href="/" className="flex items-center gap-3 px-2">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center font-display font-bold text-lg"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-primary-fg)",
              }}
            >
              S
            </div>
            <div>
              <span className="font-display font-bold text-xl tracking-tight">Sakuin</span>
              <p className="text-[11px] uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                Keuangan Pribadi
              </p>
            </div>
          </Link>

          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors"
                  style={
                    active
                      ? {
                          backgroundColor: "var(--badge-income-bg)",
                          color: "var(--accent-primary-text)",
                        }
                      : {
                          color: "var(--text-secondary)",
                        }
                  }
                >
                  <Icon size={18} strokeWidth={1.75} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-6" style={{ borderTop: "1px solid var(--border-divider)" }}>
          <div className="px-2">
            <p className="text-sm font-semibold truncate">{user?.name || "Pengguna"}</p>
            <p className="text-xs truncate" style={{ color: "var(--text-muted)" }}>
              {user?.email || ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="sakuin-btn-secondary flex-1 flex items-center justify-center gap-2 py-2 px-3 text-xs"
              aria-label="Ubah tema"
            >
              {theme === "dark" ? <Sun size={15} strokeWidth={1.75} /> : <Moon size={15} strokeWidth={1.75} />}
              <span>{theme === "dark" ? "Terang" : "Gelap"}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="sakuin-btn-secondary flex items-center justify-center p-2"
              style={{ color: "var(--accent-secondary)" }}
              title="Keluar"
              aria-label="Keluar"
            >
              <LogOut size={16} strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-20 lg:pb-8">
        {/* Top Bar */}
        <header
          className="sticky top-0 z-30 backdrop-blur-md px-4 py-4 md:px-6 lg:px-8 flex items-center justify-between gap-4"
          style={{
            backgroundColor: "color-mix(in srgb, var(--bg-canvas) 82%, transparent)",
            borderBottom: "1px solid var(--border-subtle)",
          }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 lg:hidden mb-0.5">
              <span
                className="w-6 h-6 rounded-lg flex items-center justify-center font-display font-bold text-xs"
                style={{
                  backgroundColor: "var(--accent-primary)",
                  color: "var(--accent-primary-fg)",
                }}
              >
                S
              </span>
              <span className="font-display font-bold text-base">Sakuin</span>
            </div>
            <h1 className="font-display font-semibold text-xl md:text-2xl tracking-tight truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs md:text-sm truncate" style={{ color: "var(--text-secondary)" }}>
                {subtitle}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="lg:hidden sakuin-btn-secondary p-2.5"
              aria-label="Ubah tema"
            >
              {theme === "dark" ? <Sun size={18} strokeWidth={1.75} /> : <Moon size={18} strokeWidth={1.75} />}
            </button>
            {onQuickAdd && (
              <button
                type="button"
                onClick={onQuickAdd}
                className="sakuin-btn-primary flex items-center gap-2 px-4 py-2.5 text-sm"
              >
                <Plus size={18} strokeWidth={2} />
                <span className="hidden sm:inline">Catat Transaksi</span>
                <span className="sm:hidden">Catat</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 py-5 md:px-6 lg:px-8 lg:py-7">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 backdrop-blur-md px-2 py-1.5 flex items-center justify-around"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg-card) 92%, transparent)",
          borderTop: "1px solid var(--border-subtle)",
        }}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-medium transition-colors"
              style={{
                color: active ? "var(--accent-primary-text)" : "var(--text-muted)",
              }}
            >
              <Icon size={18} strokeWidth={1.75} />
              <span className="truncate max-w-[56px]">{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
