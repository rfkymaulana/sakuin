import { NextResponse } from "next/server";
import { withTransaction } from "@/lib/db";
import { seedDefaultUserSetup } from "@/lib/default-data";
import { requireAuth, serverError } from "@/lib/api-helpers";

export async function DELETE() {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    await withTransaction(async (conn) => {
      await conn.execute("DELETE FROM budgets WHERE user_id = ?", [user.id]);
      await conn.execute("DELETE FROM transactions WHERE user_id = ?", [user.id]);
      await conn.execute("DELETE FROM categories WHERE user_id = ?", [user.id]);
      await conn.execute("DELETE FROM wallets WHERE user_id = ?", [user.id]);
      await seedDefaultUserSetup(conn, user.id);
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, "Gagal mereset data akun.");
  }
}
