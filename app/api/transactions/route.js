import { NextResponse } from "next/server";
import { z } from "zod";
import { query, withTransaction } from "@/lib/db";
import { requireAuth, parsePositiveInt, badRequest, serverError } from "@/lib/api-helpers";

const transactionSchema = z
  .object({
    type: z.enum(["income", "expense", "transfer"]),
    amount: z.coerce.number().positive("Nominal harus lebih dari 0").max(999999999999),
    wallet_id: z.coerce.number().int().positive("Dompet sumber wajib dipilih"),
    to_wallet_id: z.coerce.number().int().positive().nullable().optional(),
    category_id: z.coerce.number().int().positive().nullable().optional(),
    transaction_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
    note: z.string().trim().max(255).nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type === "transfer") {
      if (!data.to_wallet_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Dompet tujuan wajib dipilih untuk transfer.",
          path: ["to_wallet_id"],
        });
      } else if (data.to_wallet_id === data.wallet_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Dompet tujuan harus berbeda dengan dompet sumber.",
          path: ["to_wallet_id"],
        });
      }
    } else if (!data.category_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Kategori wajib dipilih.",
        path: ["category_id"],
      });
    }
  });

export async function GET(request) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const type = searchParams.get("type") || "";
    const categoryId = parsePositiveInt(searchParams.get("categoryId"));
    const walletId = parsePositiveInt(searchParams.get("walletId"));
    const monthYear = searchParams.get("month") || "";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 20)));
    const offset = (page - 1) * limit;

    const conditions = ["t.user_id = ?"];
    const params = [user.id];

    if (type === "income" || type === "expense" || type === "transfer") {
      conditions.push("t.type = ?");
      params.push(type);
    }

    if (categoryId) {
      conditions.push("t.category_id = ?");
      params.push(categoryId);
    }

    if (walletId) {
      conditions.push("(t.wallet_id = ? OR t.to_wallet_id = ?)");
      params.push(walletId, walletId);
    }

    if (/^\d{4}-\d{2}$/.test(monthYear)) {
      conditions.push("DATE_FORMAT(t.transaction_date, '%Y-%m') = ?");
      params.push(monthYear);
    }

    if (search) {
      conditions.push("(t.note LIKE ? OR c.name LIKE ? OR w.name LIKE ?)");
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    const whereClause = conditions.join(" AND ");

    const countRows = await query(
      `SELECT COUNT(*) AS total
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       LEFT JOIN wallets w ON w.id = t.wallet_id
       WHERE ${whereClause}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);

    const rows = await query(
      `SELECT
        t.id,
        t.type,
        t.amount,
        t.transaction_date,
        t.note,
        t.wallet_id,
        t.to_wallet_id,
        t.category_id,
        t.created_at,
        w.name AS wallet_name,
        w.color AS wallet_color,
        tw.name AS to_wallet_name,
        c.name AS category_name,
        c.icon AS category_icon,
        c.color AS category_color
       FROM transactions t
       LEFT JOIN wallets w ON w.id = t.wallet_id
       LEFT JOIN wallets tw ON tw.id = t.to_wallet_id
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE ${whereClause}
       ORDER BY t.transaction_date DESC, t.id DESC
       LIMIT ${limit} OFFSET ${offset}`,
      params
    );

    return NextResponse.json({
      transactions: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    return serverError(err, "Gagal mengambil daftar transaksi.");
  }
}

export async function POST(request) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const parsed = transactionSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message || "Data transaksi tidak valid.");
    }

    const { type, amount, wallet_id, to_wallet_id, category_id, transaction_date, note } =
      parsed.data;

    const executeInsert = async (conn) => {
      const [walletRows] = await conn.execute(
        "SELECT id FROM wallets WHERE id = ? AND user_id = ? LIMIT 1",
        [wallet_id, user.id]
      );
      if (walletRows.length === 0) {
        return { error: "Dompet sumber tidak ditemukan.", status: 404 };
      }

      if (type === "transfer") {
        const [toWalletRows] = await conn.execute(
          "SELECT id FROM wallets WHERE id = ? AND user_id = ? LIMIT 1",
          [to_wallet_id, user.id]
        );
        if (toWalletRows.length === 0) {
          return { error: "Dompet tujuan tidak ditemukan.", status: 404 };
        }
      } else {
        const [catRows] = await conn.execute(
          "SELECT id, type FROM categories WHERE id = ? AND user_id = ? LIMIT 1",
          [category_id, user.id]
        );
        if (catRows.length === 0) {
          return { error: "Kategori tidak ditemukan.", status: 404 };
        }
      }

      const [res] = await conn.execute(
        `INSERT INTO transactions
         (user_id, wallet_id, to_wallet_id, category_id, type, amount, transaction_date, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          user.id,
          wallet_id,
          type === "transfer" ? to_wallet_id : null,
          type === "transfer" ? null : category_id,
          type,
          amount,
          transaction_date,
          note || null,
        ]
      );

      return { id: res.insertId };
    };

    const result = await withTransaction(executeInsert);
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ id: result.id }, { status: 201 });
  } catch (err) {
    return serverError(err, "Gagal menyimpan transaksi.");
  }
}
