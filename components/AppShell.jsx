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

const TOP_NAV_ITEMS = [
  { href: "/", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/transaksi", label: "Riwayat", icon: ArrowLeftRight },
  { href: "/dompet", label: "Kantong", icon: Wallet },
  { href: "/anggaran", label: "Anggaran", icon: Target },
  { href: "/analitik", label: "Analitik", icon: PieChart },
];

export function AppShell({ user, onQuickAdd, children }) {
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
    <div className="min-h-screen flex flex-col pb-20 md:pb-8">
      {/* Top Navigation Bar */}
      <header
        className="sticky top-0 z-30 backdrop-blur-md"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg-canvas) 85%, transparent)",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <div className="max-w-[1360px] mx-auto px-4 md:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-primary-fg)",
              }}
            >
              <Wallet size={19} strokeWidth={2.2} />
            </div>
            <span className="font-display font-bold text-lg tracking-tight">Sakuin</span>
          </Link>

          {/* Center Pill Navigation (Desktop & Tablet) */}
          <nav
            className="hidden md:flex items-center gap-1 p-1 rounded-full"
            style={{
              backgroundColor: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            {TOP_NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="px-4 py-1.5 rounded-full text-xs lg:text-sm font-medium transition-all"
                  style={
                    active
                      ? {
                          backgroundColor: "var(--bg-elevated)",
                          color: "var(--accent-primary-text)",
                          border: "1px solid var(--border-hover)",
                        }
                      : {
                          color: "var(--text-secondary)",
                        }
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-full transition-colors hover:opacity-80"
              style={{
                backgroundColor: "var(--bg-card)",
                border: "1px solid var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
              aria-label="Ubah tema"
              title="Ubah tema"
            >
              {theme === "dark" ? <Sun size={16} strokeWidth={1.75} /> : <Moon size={16} strokeWidth={1.75} />}
            </button>

            <Link
              href="/pengaturan"
              className="p-2 rounded-full transition-colors hover:opacity-80"
              style={{
                backgroundColor: "var(--bg-card)",
                border: "1px solid var(--border-subtle)",
                color: pathname === "/pengaturan" ? "var(--accent-primary-text)" : "var(--text-secondary)",
              }}
              aria-label="Pengaturan & Data"
              title={`Pengaturan (${user?.name || "Akun"})`}
            >
              <Settings size={16} strokeWidth={1.75} />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="hidden sm:flex p-2 rounded-full transition-colors hover:opacity-80"
              style={{
                backgroundColor: "var(--bg-card)",
                border: "1px solid var(--border-subtle)",
                color: "var(--accent-secondary)",
              }}
              aria-label="Keluar"
              title="Keluar"
            >
              <LogOut size={16} strokeWidth={1.75} />
            </button>

            {pathname !== "/catat" && (
              <Link
                href="/catat"
                className="sakuin-btn-primary !rounded-full flex items-center gap-1.5 px-4 py-2 text-xs lg:text-sm"
              >
                <Plus size={16} strokeWidth={2.2} />
                <span>Catat</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Bento Canvas */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 py-5 md:px-6 lg:px-8 lg:py-6">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 backdrop-blur-md px-2 py-1.5 flex items-center justify-around"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg-card) 94%, transparent)",
          borderTop: "1px solid var(--border-subtle)",
        }}
      >
        {[
          TOP_NAV_ITEMS[0],
          TOP_NAV_ITEMS[1],
          { href: "/catat", label: "Catat", icon: Plus, isCta: true },
          TOP_NAV_ITEMS[2],
          TOP_NAV_ITEMS[3],
        ].map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          if (item.isCta) {
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-center w-11 h-11 -mt-4 rounded-full shadow-lg"
                style={{
                  backgroundColor: "var(--accent-primary)",
                  color: "var(--accent-primary-fg)",
                }}
                aria-label="Catat Transaksi"
              >
                <Icon size={20} strokeWidth={2.3} />
              </Link>
            );
          }
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl text-[10px] font-medium transition-colors"
              style={{
                color: active ? "var(--accent-primary-text)" : "var(--text-muted)",
              }}
            >
              <Icon size={18} strokeWidth={1.75} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
