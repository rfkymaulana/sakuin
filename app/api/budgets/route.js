import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { getCurrentMonthYear } from "@/lib/format";
import { requireAuth, badRequest, serverError } from "@/lib/api-helpers";

const budgetSchema = z.object({
  category_id: z.coerce.number().int().positive("Kategori wajib dipilih"),
  month_year: z.string().regex(/^\d{4}-\d{2}$/, "Format bulan harus YYYY-MM"),
  limit_amount: z.coerce.number().positive("Batas anggaran harus lebih dari 0").max(999999999999),
});

export async function GET(request) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(request.url);
    const monthParam = searchParams.get("month");
    const monthYear = /^\d{4}-\d{2}$/.test(monthParam || "")
      ? monthParam
      : getCurrentMonthYear();

    const budgets = await query(
      `SELECT
        b.id,
        b.category_id,
        b.month_year,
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
       ORDER BY (spent_amount / NULLIF(b.limit_amount, 0)) DESC, c.name ASC`,
      [user.id, monthYear]
    );

    return NextResponse.json({ month_year: monthYear, budgets });
  } catch (err) {
    return serverError(err, "Gagal mengambil data anggaran.");
  }
}

export async function POST(request) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const parsed = budgetSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message || "Data anggaran tidak valid.");
    }

    const { category_id, month_year, limit_amount } = parsed.data;

    const catRows = await query(
      "SELECT id, type FROM categories WHERE id = ? AND user_id = ? LIMIT 1",
      [category_id, user.id]
    );
    if (catRows.length === 0) {
      return NextResponse.json({ error: "Kategori tidak ditemukan." }, { status: 404 });
    }
    if (catRows[0].type !== "expense") {
      return badRequest("Anggaran hanya dapat dibuat untuk kategori pengeluaran.");
    }

    await query(
      `INSERT INTO budgets (user_id, category_id, month_year, limit_amount)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE limit_amount = VALUES(limit_amount)`,
      [user.id, category_id, month_year, limit_amount]
    );

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    return serverError(err, "Gagal menyimpan anggaran.");
  }
}
