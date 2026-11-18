// All business calculations live here so they can move to the backend later.
import type { Student, Voucher, VoucherRecord, VoucherStatus } from "./types";

export const PAYMENT_METHODS = ["Cash", "Bank Transfer", "EasyPaisa/JazzCash"] as const;
export const PK_PHONE = /^03\d{2}-?\d{7}$/;

export function remainingBalance(v: Pick<VoucherRecord, "amount" | "paidAmount">) {
  return Math.max(0, v.amount - v.paidAmount);
}

export function voucherStatus(
  v: Pick<VoucherRecord, "amount" | "paidAmount" | "dueDate">,
  today: string,
): VoucherStatus {
  if (v.paidAmount >= v.amount && v.amount > 0) return "Paid";
  if (today > v.dueDate) return "Overdue";
  if (v.paidAmount > 0) return "Partial";
  return "Pending";
}

export function toVoucher(r: VoucherRecord, student: Student, today: string): Voucher {
  return { ...r, student, remainingBalance: remainingBalance(r), status: voucherStatus(r, today) };
}

export function monthTotals(vouchers: Pick<VoucherRecord, "amount" | "paidAmount">[]) {
  const expected = vouchers.reduce((a, v) => a + v.amount, 0);
  const collected = vouchers.reduce((a, v) => a + v.paidAmount, 0);
  return {
    expected,
    collected,
    pending: Math.max(0, expected - collected),
    percent: expected ? Math.round((collected / expected) * 100) : 0,
  };
}

export function receiptNumber(year: number, seq: number) {
  return `RCP-${year}-${String(seq).padStart(4, "0")}`;
}
export function voucherNumber(month: string, seq: number) {
  return `FV-${month.replace("-", "")}-${String(seq).padStart(4, "0")}`;
}

export function validatePaymentAmount(amount: number, remaining: number): string | null {
  if (!Number.isFinite(amount) || amount <= 0) return "Enter an amount greater than 0";
  if (amount > remaining) return "Amount cannot exceed the remaining balance";
  return null;
}

/** Local calendar date as YYYY-MM-DD (not UTC, so late-evening entries stay on today). */
export function todayISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
/** Local calendar month as YYYY-MM. */
export function currentMonth() {
  return todayISO().slice(0, 7);
}

export function formatPKR(n: number) {
  return "PKR " + Math.round(n).toLocaleString("en-PK");
}
export function monthLabel(m: string) {
  const [y = 2026, mm = 1] = m.split("-").map(Number);
  return new Date(y, mm - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" });
}
export function formatDate(d: string) {
  return new Date(d + "T00:00:00").toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
export function initials(name: string) {
  return name
    .split(" ")
    .map((x) => x[0])
    .slice(0, 2)
    .join("");
}
