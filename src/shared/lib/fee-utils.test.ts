import { describe, expect, it } from "vitest";
import { receiptNumber, validatePaymentAmount, voucherStatus, PK_PHONE } from "./fee-utils";

describe("fee rules", () => {
  it("payment cannot exceed remaining balance", () => {
    expect(validatePaymentAmount(5001, 5000)).not.toBeNull();
    expect(validatePaymentAmount(5000, 5000)).toBeNull();
    expect(validatePaymentAmount(0, 5000)).not.toBeNull();
  });
  it("receipt number format RCP-YYYY-NNNN", () => {
    expect(receiptNumber(2026, 1)).toBe("RCP-2026-0001");
  });
  it("status: paid, partial, overdue, pending", () => {
    const due = "2026-11-10";
    // Full payment -> Paid regardless of date
    expect(voucherStatus({ amount: 100, paidAmount: 100, dueDate: due }, "2026-11-20")).toBe(
      "Paid",
    );
    // Partial payment after due date -> Overdue
    expect(voucherStatus({ amount: 100, paidAmount: 40, dueDate: due }, "2026-11-20")).toBe(
      "Overdue",
    );
    // Partial payment before due date -> Partial
    expect(voucherStatus({ amount: 100, paidAmount: 40, dueDate: due }, "2026-11-05")).toBe(
      "Partial",
    );
    // Unpaid after due date -> Overdue
    expect(voucherStatus({ amount: 100, paidAmount: 0, dueDate: due }, "2026-11-20")).toBe(
      "Overdue",
    );
    // Unpaid before due date -> Pending
    expect(voucherStatus({ amount: 100, paidAmount: 0, dueDate: due }, "2026-11-05")).toBe(
      "Pending",
    );
  });
  it("phone format", () => {
    expect(PK_PHONE.test("0300-1234567")).toBe(true);
    expect(PK_PHONE.test("12345")).toBe(false);
  });
});
