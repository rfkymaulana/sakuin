import { format, parseISO, isValid } from "date-fns";
import { id as idLocale } from "date-fns/locale";

export function formatRupiah(amount, options = {}) {
  const { compact = false, showPlus = false } = options;
  const num = Number(amount || 0);
  const abs = Math.abs(num);

  if (compact && abs >= 1_000_000_000) {
    const val = (abs / 1_000_000_000).toLocaleString("id-ID", {
      maximumFractionDigits: 1,
    });
    const sign = num < 0 ? "-" : showPlus && num > 0 ? "+" : "";
    return `${sign}Rp ${val} M`;
  }

  if (compact && abs >= 1_000_000) {
    const val = (abs / 1_000_000).toLocaleString("id-ID", {
      maximumFractionDigits: 1,
    });
    const sign = num < 0 ? "-" : showPlus && num > 0 ? "+" : "";
    return `${sign}Rp ${val} Jt`;
  }

  const formatted = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
    .format(abs)
    .replace(/\s+/g, " ");

  if (num < 0) return `-${formatted}`;
  if (showPlus && num > 0) return `+${formatted}`;
  return formatted;
}

export function formatDateId(dateInput, pattern = "d MMM yyyy") {
  if (!dateInput) return "-";
  const date =
    typeof dateInput === "string"
      ? parseISO(dateInput.slice(0, 10))
      : new Date(dateInput);
  if (!isValid(date)) return "-";
  return format(date, pattern, { locale: idLocale });
}

export function formatMonthYearId(monthYear) {
  if (!monthYear || !/^\d{4}-\d{2}$/.test(monthYear)) return monthYear || "-";
  const date = parseISO(`${monthYear}-01`);
  if (!isValid(date)) return monthYear;
  return format(date, "MMMM yyyy", { locale: idLocale });
}

export function getCurrentMonthYear() {
  return format(new Date(), "yyyy-MM");
}

export function getTodayDateString() {
  return format(new Date(), "yyyy-MM-dd");
}
