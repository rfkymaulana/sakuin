import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireAuth, serverError } from "@/lib/api-helpers";

function escapeCsv(val) {
  const str = String(val ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request) {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(request.url);
    const formatType = searchParams.get("format") === "csv" ? "csv" : "json";

    const wallets = await query(
      "SELECT id, name, type, initial_balance, color, icon FROM wallets WHERE user_id = ? ORDER BY id ASC",
      [user.id]
    );
    const categories = await query(
      "SELECT id, name, type, icon, color, is_default FROM categories WHERE user_id = ? ORDER BY id ASC",
      [user.id]
    );
    const transactions = await query(
      `SELECT
        t.id, t.wallet_id, t.to_wallet_id, t.category_id, t.type, t.amount, t.transaction_date, t.note,
        w.name AS wallet_name, tw.name AS to_wallet_name, c.name AS category_name
       FROM transactions t
       LEFT JOIN wallets w ON w.id = t.wallet_id
       LEFT JOIN wallets tw ON tw.id = t.to_wallet_id
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE t.user_id = ?
       ORDER BY t.transaction_date DESC, t.id DESC`,
      [user.id]
    );
    const budgets = await query(
      "SELECT id, category_id, month_year, limit_amount FROM budgets WHERE user_id = ? ORDER BY month_year DESC",
      [user.id]
    );

    if (formatType === "csv") {
      const header = ["Tanggal", "Tipe", "Kategori", "Dompet Sumber", "Dompet Tujuan", "Nominal", "Catatan"];
      const lines = [header.join(",")];
      for (const tx of transactions) {
        lines.push(
          [
            escapeCsv(tx.transaction_date),
            escapeCsv(tx.type),
            escapeCsv(tx.type === "transfer" ? "Transfer" : tx.category_name || ""),
            escapeCsv(tx.wallet_name || ""),
            escapeCsv(tx.to_wallet_name || ""),
            escapeCsv(tx.amount),
            escapeCsv(tx.note || ""),
          ].join(",")
        );
      }

      return new NextResponse(lines.join("\r\n"), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="sakuin-transaksi-${new Date().toISOString().slice(0, 10)}.csv"`,
        },
      });
    }

    const payload = {
      app: "Sakuin",
      version: 1,
      exported_at: new Date().toISOString(),
      wallets,
      categories,
      transactions: transactions.map((t) => ({
        id: t.id,
        wallet_id: t.wallet_id,
        to_wallet_id: t.to_wallet_id,
        category_id: t.category_id,
        type: t.type,
        amount: Number(t.amount),
        transaction_date: String(t.transaction_date).slice(0, 10),
        note: t.note || null,
      })),
      budgets,
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="sakuin-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  } catch (err) {
    return serverError(err, "Gagal mengekspor data.");
  }
}
