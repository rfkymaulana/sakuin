import { NextResponse } from "next/server";
import { z } from "zod";
import { query, withTransaction } from "@/lib/db";
import { requireAuth, parsePositiveInt, badRequest, serverError } from "@/lib/api-helpers";

const transactionUpdateSchema = z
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

export async function PUT(request, context) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const txId = parsePositiveInt(id);
    if (!txId) return badRequest("ID transaksi tidak valid.");

    const body = await request.json();
    const parsed = transactionUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message || "Data transaksi tidak valid.");
    }

    const { type, amount, wallet_id, to_wallet_id, category_id, transaction_date, note } =
      parsed.data;

    const result = await withTransaction(async (conn) => {
      const [walletRows] = await conn.execute(
        "SELECT id FROM wallets WHERE id = ? AND user_id = ? LIMIT 1",
        [wallet_id, user.id]
      );
      if (walletRows.length === 0) {
        return { error: "Dompet sumber tidak ditemukan.", status: 404 };
      }

      if (type === "transfer") {
        const [toRows] = await conn.execute(
          "SELECT id FROM wallets WHERE id = ? AND user_id = ? LIMIT 1",
          [to_wallet_id, user.id]
        );
        if (toRows.length === 0) {
          return { error: "Dompet tujuan tidak ditemukan.", status: 404 };
        }
      } else {
        const [catRows] = await conn.execute(
          "SELECT id FROM categories WHERE id = ? AND user_id = ? LIMIT 1",
          [category_id, user.id]
        );
        if (catRows.length === 0) {
          return { error: "Kategori tidak ditemukan.", status: 404 };
        }
      }

      const [res] = await conn.execute(
        `UPDATE transactions
         SET type = ?, amount = ?, wallet_id = ?, to_wallet_id = ?, category_id = ?, transaction_date = ?, note = ?
         WHERE id = ? AND user_id = ?`,
        [
          type,
          amount,
          wallet_id,
          type === "transfer" ? to_wallet_id : null,
          type === "transfer" ? null : category_id,
          transaction_date,
          note || null,
          txId,
          user.id,
        ]
      );

      if (res.affectedRows === 0) {
        return { error: "Transaksi tidak ditemukan.", status: 404 };
      }

      return { ok: true };
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, "Gagal memperbarui transaksi.");
  }
}

export async function DELETE(_request, context) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const txId = parsePositiveInt(id);
    if (!txId) return badRequest("ID transaksi tidak valid.");

    const res = await query("DELETE FROM transactions WHERE id = ? AND user_id = ?", [
      txId,
      user.id,
    ]);

    if (res.affectedRows === 0) {
      return NextResponse.json({ error: "Transaksi tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, "Gagal menghapus transaksi.");
  }
}
