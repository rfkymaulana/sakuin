import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { requireAuth, parsePositiveInt, badRequest, serverError } from "@/lib/api-helpers";

const categoryUpdateSchema = z.object({
  name: z.string().trim().min(1, "Nama kategori wajib diisi").max(100),
  icon: z.string().trim().min(1).max(50),
  color: z.string().trim().min(3).max(20),
});

export async function PUT(request, context) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const categoryId = parsePositiveInt(id);
    if (!categoryId) return badRequest("ID kategori tidak valid.");

    const body = await request.json();
    const parsed = categoryUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message || "Data kategori tidak valid.");
    }

    const { name, icon, color } = parsed.data;
    const res = await query(
      `UPDATE categories SET name = ?, icon = ?, color = ?
       WHERE id = ? AND user_id = ?`,
      [name, icon, color, categoryId, user.id]
    );

    if (res.affectedRows === 0) {
      return NextResponse.json({ error: "Kategori tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, "Gagal memperbarui kategori.");
  }
}

export async function DELETE(_request, context) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const categoryId = parsePositiveInt(id);
    if (!categoryId) return badRequest("ID kategori tidak valid.");

    const res = await query("DELETE FROM categories WHERE id = ? AND user_id = ?", [
      categoryId,
      user.id,
    ]);

    if (res.affectedRows === 0) {
      return NextResponse.json({ error: "Kategori tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, "Gagal menghapus kategori.");
  }
}
