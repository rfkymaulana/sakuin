import { NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { verifyPassword, setSessionCookie } from "@/lib/auth";
import { badRequest, serverError } from "@/lib/api-helpers";

const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
});

export async function POST(request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message || "Data login tidak valid.");
    }

    const email = parsed.data.email.toLowerCase();
    const { password } = parsed.data;

    const rows = await query(
      "SELECT id, name, email, password_hash FROM users WHERE email = ? LIMIT 1",
      [email]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: "Email atau kata sandi salah." }, { status: 401 });
    }

    const userRow = rows[0];
    const valid = await verifyPassword(password, userRow.password_hash);
    if (!valid) {
      return NextResponse.json({ error: "Email atau kata sandi salah." }, { status: 401 });
    }

    const user = { id: userRow.id, name: userRow.name, email: userRow.email };
    await setSessionCookie(user);

    return NextResponse.json({ user });
  } catch (err) {
    return serverError(err, "Gagal masuk ke akun.");
  }
}
