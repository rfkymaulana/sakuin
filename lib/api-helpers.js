import { NextResponse } from "next/server";
import { getCurrentUser } from "./auth";

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Sesi tidak valid atau telah berakhir. Silakan login kembali." },
        { status: 401 }
      ),
    };
  }
  return { user, errorResponse: null };
}

export function parsePositiveInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

export function badRequest(message, details = null) {
  return NextResponse.json(
    details ? { error: message, details } : { error: message },
    { status: 400 }
  );
}

export function serverError(err, fallback = "Terjadi kesalahan pada server.") {
  console.error(err);
  return NextResponse.json({ error: fallback }, { status: 500 });
}
