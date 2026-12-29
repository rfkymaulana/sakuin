import { NextResponse } from "next/server";
import { z } from "zod";
import { withTransaction } from "@/lib/db";
import { requireAuth, badRequest, serverError } from "@/lib/api-helpers";

const importSchema = z.object({
  wallets: z
    .array(
      z.object({
        id: z.coerce.number().int().optional(),
        name: z.string().trim().min(1).max(100),
        type: z.string().trim().max(50).default("cash"),
        initial_balance: z.coerce.number().default(0),
        color: z.string().trim().max(20).default("#C6FF3D"),
        icon: z.string().trim().max(50).default("Wallet"),
      })
    )
    .min(1, "Data dompet minimal 1"),
  categories: z
    .array(
      z.object({
        id: z.coerce.number().int().optional(),
        name: z.string().trim().min(1).max(100),
        type: z.enum(["income", "expense"]),
        icon: z.string().trim().max(50).default("Tag"),
        color: z.string().trim().max(20).default("#A78BFA"),
        is_default: z.coerce.number().int().optional(),
      })
    )
    .default([]),
  transactions: z
    .array(
      z.object({
        wallet_id: z.coerce.number().int(),
        to_wallet_id: z.coerce.number().int().nullable().optional(),
        category_id: z.coerce.number().int().nullable().optional(),
        type: z.enum(["income", "expense", "transfer"]),
        amount: z.coerce.number().positive(),
        transaction_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        note: z.string().max(255).nullable().optional(),
      })
    )
    .default([]),
  budgets: z
    .array(
      z.object({
        category_id: z.coerce.number().int(),
        month_year: z.string().regex(/^\d{4}-\d{2}$/),
        limit_amount: z.coerce.number().positive(),
      })
    )
    .default([]),
});

export async function POST(request) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const parsed = importSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message || "Format file JSON backup tidak valid.");
    }

    const { wallets, categories, transactions, budgets } = parsed.data;

    await withTransaction(async (conn) => {
      await conn.execute("DELETE FROM budgets WHERE user_id = ?", [user.id]);
      await conn.execute("DELETE FROM transactions WHERE user_id = ?", [user.id]);
      await conn.execute("DELETE FROM categories WHERE user_id = ?", [user.id]);
      await conn.execute("DELETE FROM wallets WHERE user_id = ?", [user.id]);

      const walletIdMap = new Map();
      for (const w of wallets) {
        const [res] = await conn.execute(
          `INSERT INTO wallets (user_id, name, type, initial_balance, color, icon)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [user.id, w.name, w.type || "cash", w.initial_balance || 0, w.color || "#C6FF3D", w.icon || "Wallet"]
        );
        if (w.id != null) {
          walletIdMap.set(Number(w.id), res.insertId);
        }
      }

      const categoryIdMap = new Map();
      for (const c of categories) {
        const [res] = await conn.execute(
          `INSERT INTO categories (user_id, name, type, icon, color, is_default)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [user.id, c.name, c.type, c.icon || "Tag", c.color || "#A78BFA", c.is_default ? 1 : 0]
        );
        if (c.id != null) {
          categoryIdMap.set(Number(c.id), res.insertId);
        }
      }

      for (const t of transactions) {
        const newWalletId = walletIdMap.get(Number(t.wallet_id));
        if (!newWalletId) continue;

        const newToWalletId =
          t.type === "transfer" && t.to_wallet_id ? walletIdMap.get(Number(t.to_wallet_id)) || null : null;
        const newCategoryId =
          t.type !== "transfer" && t.category_id ? categoryIdMap.get(Number(t.category_id)) || null : null;

        if (t.type === "transfer" && (!newToWalletId || newToWalletId === newWalletId)) continue;

        await conn.execute(
          `INSERT INTO transactions
           (user_id, wallet_id, to_wallet_id, category_id, type, amount, transaction_date, note)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            user.id,
            newWalletId,
            newToWalletId,
            newCategoryId,
            t.type,
            t.amount,
            t.transaction_date,
            t.note || null,
          ]
        );
      }

      for (const b of budgets) {
        const newCatId = categoryIdMap.get(Number(b.category_id));
        if (!newCatId) continue;
        await conn.execute(
          `INSERT INTO budgets (user_id, category_id, month_year, limit_amount)
           VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE limit_amount = VALUES(limit_amount)`,
          [user.id, newCatId, b.month_year, b.limit_amount]
        );
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, "Gagal mengimpor data backup.");
  }
}
