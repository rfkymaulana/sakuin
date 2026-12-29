import { NextResponse } from "next/server";
import { format, subMonths } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { query } from "@/lib/db";
import { getCurrentMonthYear } from "@/lib/format";
import { requireAuth, serverError } from "@/lib/api-helpers";

export async function GET(request) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(request.url);
    const monthParam = searchParams.get("month");
    const monthYear = /^\d{4}-\d{2}$/.test(monthParam || "")
      ? monthParam
      : getCurrentMonthYear();

    const wallets = await query(
      `SELECT
        w.id,
        w.name,
        w.type,
        w.initial_balance,
        w.color,
        w.icon,
        (
          w.initial_balance
          + COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.user_id = w.user_id AND t.wallet_id = w.id AND t.type = 'income'), 0)
          - COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.user_id = w.user_id AND t.wallet_id = w.id AND t.type = 'expense'), 0)
          - COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.user_id = w.user_id AND t.wallet_id = w.id AND t.type = 'transfer'), 0)
          + COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.user_id = w.user_id AND t.to_wallet_id = w.id AND t.type = 'transfer'), 0)
        ) AS current_balance
       FROM wallets w
       WHERE w.user_id = ?
       ORDER BY w.created_at ASC, w.id ASC`,
      [user.id]
    );

    const netBalance = wallets.reduce((sum, w) => sum + Number(w.current_balance || 0), 0);

    const monthlyTotalsRows = await query(
      `SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense
       FROM transactions
       WHERE user_id = ? AND DATE_FORMAT(transaction_date, '%Y-%m') = ?`,
      [user.id, monthYear]
    );

    const monthlyIncome = Number(monthlyTotalsRows[0]?.total_income || 0);
    const monthlyExpense = Number(monthlyTotalsRows[0]?.total_expense || 0);
    const savingsRate =
      monthlyIncome > 0
        ? Math.round(((monthlyIncome - monthlyExpense) / monthlyIncome) * 1000) / 10
        : 0;

    const expenseByCategory = await query(
      `SELECT
        c.id,
        c.name,
        c.icon,
        c.color,
        COALESCE(SUM(t.amount), 0) AS total
       FROM transactions t
       INNER JOIN categories c ON c.id = t.category_id
       WHERE t.user_id = ?
         AND t.type = 'expense'
         AND DATE_FORMAT(t.transaction_date, '%Y-%m') = ?
       GROUP BY c.id, c.name, c.icon, c.color
       ORDER BY total DESC`,
      [user.id, monthYear]
    );

    // Tren 6 bulan terakhir berdasarkan monthYear
    const [yearNum, monthNum] = monthYear.split("-").map(Number);
    const baseDate = new Date(yearNum, monthNum - 1, 1);
    const monthKeys = [];
    for (let i = 5; i >= 0; i--) {
      const d = subMonths(baseDate, i);
      monthKeys.push({
        key: format(d, "yyyy-MM"),
        label: format(d, "MMM yy", { locale: idLocale }),
      });
    }

    const trendRows = await query(
      `SELECT
        DATE_FORMAT(transaction_date, '%Y-%m') AS ym,
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense
       FROM transactions
       WHERE user_id = ?
         AND DATE_FORMAT(transaction_date, '%Y-%m') BETWEEN ? AND ?
       GROUP BY ym`,
      [user.id, monthKeys[0].key, monthKeys[monthKeys.length - 1].key]
    );

    const trendMap = new Map(trendRows.map((r) => [r.ym, r]));
    const monthlyTrend = monthKeys.map((m) => {
      const found = trendMap.get(m.key);
      return {
        month: m.key,
        label: m.label,
        income: Number(found?.income || 0),
        expense: Number(found?.expense || 0),
      };
    });

    const recentTransactions = await query(
      `SELECT
        t.id,
        t.type,
        t.amount,
        t.transaction_date,
        t.note,
        t.wallet_id,
        t.to_wallet_id,
        t.category_id,
        w.name AS wallet_name,
        tw.name AS to_wallet_name,
        c.name AS category_name,
        c.icon AS category_icon,
        c.color AS category_color
       FROM transactions t
       LEFT JOIN wallets w ON w.id = t.wallet_id
       LEFT JOIN wallets tw ON tw.id = t.to_wallet_id
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE t.user_id = ?
       ORDER BY t.transaction_date DESC, t.id DESC
       LIMIT 6`,
      [user.id]
    );

    const budgets = await query(
      `SELECT
        b.id,
        b.category_id,
        b.limit_amount,
        c.name AS category_name,
        c.icon AS category_icon,
        c.color AS category_color,
        COALESCE((
          SELECT SUM(t.amount)
          FROM transactions t
          WHERE t.user_id = b.user_id
            AND t.category_id = b.category_id
            AND t.type = 'expense'
            AND DATE_FORMAT(t.transaction_date, '%Y-%m') = b.month_year
        ), 0) AS spent_amount
       FROM budgets b
       INNER JOIN categories c ON c.id = b.category_id
       WHERE b.user_id = ? AND b.month_year = ?
       ORDER BY (spent_amount / NULLIF(b.limit_amount, 0)) DESC
       LIMIT 4`,
      [user.id, monthYear]
    );

    return NextResponse.json({
      month_year: monthYear,
      summary: {
        net_balance: netBalance,
        monthly_income: monthlyIncome,
        monthly_expense: monthlyExpense,
        savings_rate: savingsRate,
      },
      wallets,
      expense_by_category: expenseByCategory,
      monthly_trend: monthlyTrend,
      recent_transactions: recentTransactions,
      top_budgets: budgets,
    });
  } catch (err) {
    return serverError(err, "Gagal memuat ringkasan dashboard.");
  }
}
