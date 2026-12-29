import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireAuth, parsePositiveInt, badRequest, serverError } from "@/lib/api-helpers";

export async function DELETE(_request, context) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const budgetId = parsePositiveInt(id);
    if (!budgetId) return badRequest("ID anggaran tidak valid.");

    const res = await query("DELETE FROM budgets WHERE id = ? AND user_id = ?", [
      budgetId,
      user.id,
    ]);

    if (res.affectedRows === 0) {
      return NextResponse.json({ error: "Anggaran tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, "Gagal menghapus anggaran.");
  }
}
