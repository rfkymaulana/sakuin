"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import { useToast } from "./ToastProvider";

export function AuthForm({ mode = "login" }) {
  const router = useRouter();
  const { showToast } = useToast();
  const isRegister = mode === "register";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister ? { name, email, password } : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || "Terjadi kesalahan. Coba lagi.");
        return;
      }

      showToast(isRegister ? "Akun berhasil dibuat! Selamat datang." : "Berhasil masuk ke Sakuin.");
      router.push("/");
      router.refresh();
    } catch {
      setErrorMsg("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md bento-card p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-7">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-bold text-xl"
            style={{
              backgroundColor: "var(--accent-primary)",
              color: "var(--accent-primary-fg)",
            }}
          >
            S
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl tracking-tight">Sakuin</h1>
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              Catatan Keuangan Pribadi
            </p>
          </div>
        </div>

        <h2 className="font-display font-semibold text-xl mb-1">
          {isRegister ? "Buat Akun Baru" : "Masuk ke Akun"}
        </h2>
        <p className="text-sm mb-6" style={{ color: "var(--text-secondary)" }}>
          {isRegister
            ? "Mulai pantau arus kas, dompet, dan anggaran bulanan Anda."
            : "Kelola keuangan pribadi Anda dengan tenang dan terukur."}
        </p>

        {errorMsg && (
          <div
            className="mb-4 px-4 py-3 rounded-xl text-sm font-medium"
            style={{
              backgroundColor: "var(--badge-expense-bg)",
              color: "var(--accent-secondary)",
            }}
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Nama Lengkap
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Mis. Budi Santoso"
                className="sakuin-input w-full px-4 py-2.5 text-sm"
                required
                minLength={2}
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="sakuin-input w-full px-4 py-2.5 text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
              Kata Sandi
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isRegister ? "Minimal 6 karakter" : "Masukkan kata sandi"}
                className="sakuin-input w-full pl-4 pr-11 py-2.5 text-sm"
                required
                minLength={isRegister ? 6 : 1}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100"
                aria-label="Tampilkan kata sandi"
              >
                {showPassword ? <EyeOff size={17} strokeWidth={1.75} /> : <Eye size={17} strokeWidth={1.75} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="sakuin-btn-primary w-full py-3 px-4 text-sm flex items-center justify-center gap-2 mt-2 disabled:opacity-60"
          >
            <span>{loading ? "Memproses..." : isRegister ? "Daftar Sekarang" : "Masuk"}</span>
            {!loading && <ArrowRight size={16} strokeWidth={2} />}
          </button>
        </form>

        <p className="text-center text-sm mt-6" style={{ color: "var(--text-secondary)" }}>
          {isRegister ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
          <Link
            href={isRegister ? "/login" : "/register"}
            className="font-semibold hover:underline"
            style={{ color: "var(--accent-primary-text)" }}
          >
            {isRegister ? "Masuk di sini" : "Daftar gratis"}
          </Link>
        </p>
      </div>
    </div>
  );
}
