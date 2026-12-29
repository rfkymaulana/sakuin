import { NextResponse } from "next/server";
import { z } from "zod";
import { query, withTransaction } from "@/lib/db";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { seedDefaultUserSetup } from "@/lib/default-data";
import { badRequest, serverError } from "@/lib/api-helpers";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(100),
  email: z.string().trim().email("Format email tidak valid").max(191),
  password: z.string().min(6, "Kata sandi minimal 6 karakter").max(100),
});

export async function POST(request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message || "Data registrasi tidak valid.");
    }

    const { name, password } = parsed.data;
    const email = parsed.data.email.toLowerCase();

    const existing = await query("SELECT id FROM users WHERE email = ? LIMIT 1", [email]);
    if (existing.length > 0) {
      return NextResponse.json(
        { error: "Email sudah terdaftar. Silakan gunakan email lain atau masuk." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const newUser = await withTransaction(async (conn) => {
      const [res] = await conn.execute(
        "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
        [name, email, passwordHash]
      );
      const userId = res.insertId;
      await seedDefaultUserSetup(conn, userId);
      return { id: userId, name, email };
    });

    await setSessionCookie(newUser);

    return NextResponse.json({ user: newUser }, { status: 201 });
  } catch (err) {
    return serverError(err, "Gagal mendaftarkan akun.");
  }
}
