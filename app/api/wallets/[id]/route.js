import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { requireAuth, parsePositiveInt, badRequest, serverError } from "@/lib/api-helpers";

const walletUpdateSchema = z.object({
  name: z.string().trim().min(1, "Nama dompet wajib diisi").max(100),
  type: z.enum(["cash", "bank", "ewallet", "investment", "other"]),
  initial_balance: z.coerce.number().min(-999999999999).max(999999999999),
  color: z.string().trim().min(3).max(20),
  icon: z.string().trim().min(1).max(50),
});

export async function PUT(request, context) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const walletId = parsePositiveInt(id);
    if (!walletId) return badRequest("ID dompet tidak valid.");

    const body = await request.json();
    const parsed = walletUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message || "Data dompet tidak valid.");
    }

    const { name, type, initial_balance, color, icon } = parsed.data;
    const res = await query(
      `UPDATE wallets
       SET name = ?, type = ?, initial_balance = ?, color = ?, icon = ?
       WHERE id = ? AND user_id = ?`,
      [name, type, initial_balance, color, icon, walletId, user.id]
    );

    if (res.affectedRows === 0) {
      return NextResponse.json({ error: "Dompet tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, "Gagal memperbarui dompet.");
  }
}

export async function DELETE(_request, context) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const walletId = parsePositiveInt(id);
    if (!walletId) return badRequest("ID dompet tidak valid.");

    const res = await query("DELETE FROM wallets WHERE id = ? AND user_id = ?", [
      walletId,
      user.id,
    ]);

    if (res.affectedRows === 0) {
      return NextResponse.json({ error: "Dompet tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, "Gagal menghapus dompet.");
  }
}
