import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { requireAuth, badRequest, serverError } from "@/lib/api-helpers";

const walletSchema = z.object({
  name: z.string().trim().min(1, "Nama dompet wajib diisi").max(100),
  type: z.enum(["cash", "bank", "ewallet", "investment", "other"]).default("cash"),
  initial_balance: z.coerce.number().min(-999999999999).max(999999999999).default(0),
  color: z.string().trim().min(3).max(20).default("#C6FF3D"),
  icon: z.string().trim().min(1).max(50).default("Wallet"),
});

export async function GET() {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const wallets = await query(
      `SELECT
        w.id,
        w.name,
        w.type,
        w.initial_balance,
        w.color,
        w.icon,
        w.created_at,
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

    return NextResponse.json({ wallets });
  } catch (err) {
    return serverError(err, "Gagal mengambil daftar dompet.");
  }
}

export async function POST(request) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const parsed = walletSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message || "Data dompet tidak valid.");
    }

    const { name, type, initial_balance, color, icon } = parsed.data;
    const res = await query(
      `INSERT INTO wallets (user_id, name, type, initial_balance, color, icon)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [user.id, name, type, initial_balance, color, icon]
    );

    return NextResponse.json(
      {
        wallet: {
          id: res.insertId,
          name,
          type,
          initial_balance,
          current_balance: initial_balance,
          color,
          icon,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return serverError(err, "Gagal membuat dompet baru.");
  }
}
