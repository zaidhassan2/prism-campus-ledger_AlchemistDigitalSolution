/**
 * Returns the current date string (YYYY-MM-DD) in the Asia/Karachi timezone.
 * Used to determine overdue status correctly regardless of server timezone.
 */
export function getKarachiDateString() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
}

/**
 * Voucher status is calculated on the server:
 * - paid_amount >= amount -> 'Paid'
 * - unpaid or partial after due_date -> 'Overdue'
 * - 0 < paid_amount < amount (before or on due date) -> 'Partial'
 * - paid_amount = 0 (before or on due date) -> 'Pending'
 *
 * @param {object} voucher - Voucher object with amount, paidAmount (or paid_amount), and dueDate (or due_date)
 * @param {string} [asOfDate] - Reference date (YYYY-MM-DD). Defaults to current Karachi date.
 * @returns {'Paid' | 'Partial' | 'Pending' | 'Overdue'}
 */
export function calculateVoucherStatus(voucher, asOfDate = null) {
  const amount = Math.round(Number(voucher.amount || 0));
  const paidAmount = Math.round(Number(voucher.paidAmount ?? voucher.paid_amount ?? 0));
  const rawDue = voucher.dueDate || voucher.due_date;

  if (paidAmount >= amount && amount > 0) {
    return "Paid";
  }

  // Use Karachi date if no reference date is provided
  const refDateStr = asOfDate ? String(asOfDate).slice(0, 10) : getKarachiDateString();

  const dueDateStr =
    typeof rawDue === "string"
      ? rawDue.slice(0, 10)
      : new Date(rawDue).toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });

  const isPastDue = refDateStr > dueDateStr;

  if (isPastDue) {
    return "Overdue";
  }

  if (paidAmount > 0) {
    return "Partial";
  }

  return "Pending";
}
