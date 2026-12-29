import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { requireAuth, badRequest, serverError } from "@/lib/api-helpers";

const categorySchema = z.object({
  name: z.string().trim().min(1, "Nama kategori wajib diisi").max(100),
  type: z.enum(["income", "expense"]),
  icon: z.string().trim().min(1).max(50).default("Tag"),
  color: z.string().trim().min(3).max(20).default("#A78BFA"),
});

export async function GET(request) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(request.url);
    const typeFilter = searchParams.get("type");

    let sql = `SELECT id, name, type, icon, color, is_default, created_at
               FROM categories
               WHERE user_id = ?`;
    const params = [user.id];

    if (typeFilter === "income" || typeFilter === "expense") {
      sql += " AND type = ?";
      params.push(typeFilter);
    }

    sql += " ORDER BY type ASC, is_default DESC, name ASC";

    const categories = await query(sql, params);
    return NextResponse.json({ categories });
  } catch (err) {
    return serverError(err, "Gagal mengambil daftar kategori.");
  }
}

export async function POST(request) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message || "Data kategori tidak valid.");
    }

    const { name, type, icon, color } = parsed.data;
    const res = await query(
      `INSERT INTO categories (user_id, name, type, icon, color, is_default)
       VALUES (?, ?, ?, ?, ?, 0)`,
      [user.id, name, type, icon, color]
    );

    return NextResponse.json(
      { category: { id: res.insertId, name, type, icon, color, is_default: 0 } },
      { status: 201 }
    );
  } catch (err) {
    return serverError(err, "Gagal membuat kategori.");
  }
}
