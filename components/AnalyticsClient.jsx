"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import { AppShell } from "./AppShell";
import { useToast } from "./ToastProvider";
import { formatRupiah, formatMonthYearId, getCurrentMonthYear } from "@/lib/format";

export function AnalyticsClient({ user }) {
  const { showToast } = useToast();
  const [month, setMonth] = useState(getCurrentMonthYear());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/dashboard?month=${encodeURIComponent(month)}`);
        if (!res.ok) throw new Error("Gagal memuat data analitik");
        const json = await res.json();
        if (active) setData(json);
      } catch (err) {
        if (active) showToast(err.message, "error");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [month, showToast]);

  const expenseByCategory = data?.expense_by_category || [];
  const monthlyTrend = data?.monthly_trend || [];
  const totalExpense = expenseByCategory.reduce((s, c) => s + Number(c.total || 0), 0);

  return (
    <AppShell
      user={user}
      title="Analitik Keuangan"
      subtitle={`Visualisasi arus kas & pengeluaran ${formatMonthYearId(month)}`}
    >
      <div className="flex items-center gap-2 mb-5">
        <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
          Periode:
        </span>
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="sakuin-input px-3 py-1.5 text-sm font-medium"
        />
      </div>

      {loading && !data ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="bento-card p-6 h-80 animate-pulse lg:col-span-7" />
          <div className="bento-card p-6 h-80 animate-pulse lg:col-span-5" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Tren Pemasukan vs Pengeluaran (Area Chart) */}
          <div className="bento-card p-5 lg:p-6 lg:col-span-7">
            <h2 className="font-display font-semibold text-lg mb-1">
              Tren Pemasukan vs Pengeluaran
            </h2>
            <p className="text-xs mb-5" style={{ color: "var(--text-muted)" }}>
              Pergerakan 6 bulan terakhir berakhir pada {formatMonthYearId(month)}
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <XAxis dataKey="label" stroke="#71717A" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke="#71717A"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatRupiah(v, { compact: true })}
                  />
                  <Tooltip
                    formatter={(value) => formatRupiah(value)}
                    contentStyle={{
                      backgroundColor: "var(--bg-elevated)",
                      border: "1px solid var(--border-hover)",
                      borderRadius: "12px",
                      color: "var(--text-primary)",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="income"
                    name="Pemasukan"
                    stroke="#C6FF3D"
                    fill="rgba(198, 255, 61, 0.16)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="expense"
                    name="Pengeluaran"
                    stroke="#FF5C8A"
                    fill="rgba(255, 92, 138, 0.16)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Distribusi Pengeluaran Donut */}
          <div className="bento-card p-5 lg:p-6 lg:col-span-5">
            <h2 className="font-display font-semibold text-lg mb-1">
              Distribusi Pengeluaran
            </h2>
            <p className="text-xs mb-4" style={{ color: "var(--text-muted)" }}>
              Total pengeluaran: <span className="font-display font-semibold">{formatRupiah(totalExpense)}</span>
            </p>

            {expenseByCategory.length === 0 ? (
              <div className="py-16 text-center text-sm" style={{ color: "var(--text-muted)" }}>
                Belum ada pengeluaran pada bulan ini.
              </div>
            ) : (
              <>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={expenseByCategory}
                        dataKey="total"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={80}
                        paddingAngle={3}
                      >
                        {expenseByCategory.map((c) => (
                          <Cell key={c.id} fill={c.color || "#FF5C8A"} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => formatRupiah(value)}
                        contentStyle={{
                          backgroundColor: "var(--bg-elevated)",
                          border: "1px solid var(--border-hover)",
                          borderRadius: "12px",
                          color: "var(--text-primary)",
                          fontSize: "12px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2.5 mt-3">
                  {expenseByCategory.map((c) => {
                    const pct = totalExpense > 0 ? Math.round((Number(c.total) / totalExpense) * 100) : 0;
                    return (
                      <div key={c.id} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: c.color || "#FF5C8A" }}
                          />
                          <span className="truncate font-medium">{c.name}</span>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                          <span style={{ color: "var(--text-muted)" }}>{pct}%</span>
                          <span className="font-display font-semibold">{formatRupiah(c.total)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Perbandingan Bulanan Bar Chart */}
          <div className="bento-card p-5 lg:p-6 lg:col-span-12">
            <h2 className="font-display font-semibold text-lg mb-4">
              Perbandingan Arus Kas Bulanan
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyTrend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <XAxis dataKey="label" stroke="#71717A" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke="#71717A"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatRupiah(v, { compact: true })}
                  />
                  <Tooltip
                    formatter={(value) => formatRupiah(value)}
                    contentStyle={{
                      backgroundColor: "var(--bg-elevated)",
                      border: "1px solid var(--border-hover)",
                      borderRadius: "12px",
                      color: "var(--text-primary)",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="income" name="Pemasukan" fill="#C6FF3D" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" name="Pengeluaran" fill="#FF5C8A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
