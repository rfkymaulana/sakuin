export const DEFAULT_CATEGORIES = [
  // Pengeluaran
  { name: "Makan & Minum", type: "expense", icon: "Utensils", color: "#FF5C8A", is_default: 1 },
  { name: "Transportasi", type: "expense", icon: "Car", color: "#FB923C", is_default: 1 },
  { name: "Belanja Harian", type: "expense", icon: "ShoppingBag", color: "#F472B6", is_default: 1 },
  { name: "Tagihan & Utilitas", type: "expense", icon: "Receipt", color: "#38BDF8", is_default: 1 },
  { name: "Hiburan", type: "expense", icon: "Gamepad2", color: "#A78BFA", is_default: 1 },
  { name: "Kesehatan", type: "expense", icon: "HeartPulse", color: "#F87171", is_default: 1 },
  { name: "Pendidikan", type: "expense", icon: "GraduationCap", color: "#818CF8", is_default: 1 },
  { name: "Lainnya", type: "expense", icon: "MoreHorizontal", color: "#A1A1AA", is_default: 1 },
  // Pemasukan
  { name: "Gaji", type: "income", icon: "Briefcase", color: "#C6FF3D", is_default: 1 },
  { name: "Bonus & THR", type: "income", icon: "Gift", color: "#4ADE80", is_default: 1 },
  { name: "Freelance", type: "income", icon: "Laptop", color: "#2DD4BF", is_default: 1 },
  { name: "Investasi", type: "income", icon: "TrendingUp", color: "#A78BFA", is_default: 1 },
  { name: "Pemasukan Lain", type: "income", icon: "PlusCircle", color: "#C6FF3D", is_default: 1 },
];

export const DEFAULT_WALLETS = [
  { name: "Dompet Tunai", type: "cash", initial_balance: 0, color: "#C6FF3D", icon: "Banknote" },
  { name: "Rekening Bank", type: "bank", initial_balance: 0, color: "#A78BFA", icon: "Landmark" },
];

export async function seedDefaultUserSetup(conn, userId) {
  for (const cat of DEFAULT_CATEGORIES) {
    await conn.execute(
      `INSERT INTO categories (user_id, name, type, icon, color, is_default)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, cat.name, cat.type, cat.icon, cat.color, cat.is_default]
    );
  }

  for (const w of DEFAULT_WALLETS) {
    await conn.execute(
      `INSERT INTO wallets (user_id, name, type, initial_balance, color, icon)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, w.name, w.type, w.initial_balance, w.color, w.icon]
    );
  }
}
