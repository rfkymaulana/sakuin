import { NextResponse } from "next/server";
import { format, subDays, subMonths } from "date-fns";
import { withTransaction } from "@/lib/db";
import { requireAuth, serverError } from "@/lib/api-helpers";

export async function POST() {
  try {
    const { user, errorResponse } = await requireAuth();
    if (errorResponse) return errorResponse;

    await withTransaction(async (conn) => {
      // Pastikan kategori & dompet ada
      let [wallets] = await conn.execute(
        "SELECT id, name FROM wallets WHERE user_id = ? ORDER BY id ASC",
        [user.id]
      );
      if (wallets.length < 2) {
        await conn.execute(
          `INSERT INTO wallets (user_id, name, type, initial_balance, color, icon)
           VALUES (?, 'Dompet Tunai', 'cash', 750000, '#C6FF3D', 'Banknote'),
                  (?, 'Bank BCA', 'bank', 8500000, '#A78BFA', 'Landmark'),
                  (?, 'GoPay', 'ewallet', 450000, '#38BDF8', 'Smartphone')`,
          [user.id, user.id, user.id]
        );
        [wallets] = await conn.execute(
          "SELECT id, name FROM wallets WHERE user_id = ? ORDER BY id ASC",
          [user.id]
        );
      }

      const [categories] = await conn.execute(
        "SELECT id, name, type FROM categories WHERE user_id = ?",
        [user.id]
      );

      const findCat = (name, type) =>
        categories.find((c) => c.name === name && c.type === type)?.id ||
        categories.find((c) => c.type === type)?.id ||
        null;

      const w1 = wallets[0].id;
      const w2 = wallets[1]?.id || wallets[0].id;
      const w3 = wallets[2]?.id || w2;

      const now = new Date();
      const thisMonth = format(now, "yyyy-MM");
      const lastMonthDate = subMonths(now, 1);

      const sampleTransactions = [
        { wallet: w2, to: null, cat: findCat("Gaji", "income"), type: "income", amount: 12500000, date: `${thisMonth}-01`, note: "Gaji Bulanan" },
        { wallet: w2, to: null, cat: findCat("Freelance", "income"), type: "income", amount: 2400000, date: format(subDays(now, 4), "yyyy-MM-dd"), note: "Proyek Desain UI" },
        { wallet: w2, to: w3, cat: null, type: "transfer", amount: 1000000, date: format(subDays(now, 3), "yyyy-MM-dd"), note: "Top up GoPay" },
        { wallet: w3, to: null, cat: findCat("Makan & Minum", "expense"), type: "expense", amount: 185000, date: format(subDays(now, 2), "yyyy-MM-dd"), note: "Makan siang & kopi" },
        { wallet: w1, to: null, cat: findCat("Transportasi", "expense"), type: "expense", amount: 120000, date: format(subDays(now, 2), "yyyy-MM-dd"), note: "Bensin & parkir" },
        { wallet: w2, to: null, cat: findCat("Tagihan & Utilitas", "expense"), type: "expense", amount: 650000, date: format(subDays(now, 5), "yyyy-MM-dd"), note: "Internet & listrik" },
        { wallet: w3, to: null, cat: findCat("Belanja Harian", "expense"), type: "expense", amount: 420000, date: format(subDays(now, 6), "yyyy-MM-dd"), note: "Kebutuhan rumah tangga" },
        { wallet: w2, to: null, cat: findCat("Hiburan", "expense"), type: "expense", amount: 250000, date: format(subDays(now, 1), "yyyy-MM-dd"), note: "Nonton & langganan musik" },
        // Bulan lalu agar grafik tren terlihat kaya
        { wallet: w2, to: null, cat: findCat("Gaji", "income"), type: "income", amount: 12000000, date: format(lastMonthDate, "yyyy-MM-01"), note: "Gaji Bulan Lalu" },
        { wallet: w2, to: null, cat: findCat("Makan & Minum", "expense"), type: "expense", amount: 1650000, date: format(lastMonthDate, "yyyy-MM-12"), note: "Konsumsi bulanan" },
        { wallet: w2, to: null, cat: findCat("Tagihan & Utilitas", "expense"), type: "expense", amount: 720000, date: format(lastMonthDate, "yyyy-MM-15"), note: "Tagihan rutin" },
      ];

      for (const tx of sampleTransactions) {
        if (tx.type === "transfer" && tx.wallet === tx.to) continue;
        await conn.execute(
          `INSERT INTO transactions (user_id, wallet_id, to_wallet_id, category_id, type, amount, transaction_date, note)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [user.id, tx.wallet, tx.to, tx.cat, tx.type, tx.amount, tx.date, tx.note]
        );
      }

      const makanId = findCat("Makan & Minum", "expense");
      const belanjaId = findCat("Belanja Harian", "expense");
      const tagihanId = findCat("Tagihan & Utilitas", "expense");

      for (const [catId, limitAmt] of [
        [makanId, 2000000],
        [belanjaId, 1500000],
        [tagihanId, 800000],
      ]) {
        if (!catId) continue;
        await conn.execute(
          `INSERT INTO budgets (user_id, category_id, month_year, limit_amount)
           VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE limit_amount = VALUES(limit_amount)`,
          [user.id, catId, thisMonth, limitAmt]
        );
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err, "Gagal memuat data contoh.");
  }
}
