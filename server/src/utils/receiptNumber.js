/**
 * Safe receipt and voucher number generator formatting utilities.
 */

export function formatReceiptNumber(year, sequence) {
  return `RCP-${year}-${String(sequence).padStart(4, "0")}`;
}

export function formatVoucherNumber(year, month, sequence) {
  const mm = String(month).padStart(2, "0");
  return `VCH-${year}-${mm}-${String(sequence).padStart(4, "0")}`;
}
