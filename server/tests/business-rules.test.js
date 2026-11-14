import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculateVoucherStatus } from "../src/utils/status.js";
import { calculateRemaining, toCents, fromCents, sumMoney } from "../src/utils/money.js";
import { formatReceiptNumber, formatVoucherNumber } from "../src/utils/receiptNumber.js";

describe("Business Rule 1: Voucher Status Calculation", () => {
  const asOf = "2026-11-14";

  it("calculates 'Paid' when paidAmount equals amount", () => {
    const status = calculateVoucherStatus(
      { amount: 7000, paidAmount: 7000, dueDate: "2026-11-10" },
      asOf,
    );
    assert.equal(status, "Paid");
  });

  it("calculates 'Partial' when 0 < paidAmount < amount before/on due date", () => {
    const status = calculateVoucherStatus(
      { amount: 7000, paidAmount: 3000, dueDate: "2026-11-20" },
      asOf,
    );
    assert.equal(status, "Partial");
  });

  it("calculates 'Pending' when paidAmount is 0 before/on due date", () => {
    const status = calculateVoucherStatus(
      { amount: 7000, paidAmount: 0, dueDate: "2026-11-20" },
      asOf,
    );
    assert.equal(status, "Pending");
  });

  it("calculates 'Overdue' when unpaid after due date", () => {
    const status = calculateVoucherStatus(
      { amount: 7000, paidAmount: 0, dueDate: "2026-11-10" },
      asOf,
    );
    assert.equal(status, "Overdue");
  });

  it("calculates 'Overdue' when partial after due date", () => {
    const status = calculateVoucherStatus(
      { amount: 7000, paidAmount: 3000, dueDate: "2026-11-10" },
      asOf,
    );
    assert.equal(status, "Overdue");
  });
});

describe("Business Rule 4 & Voucher Format: Numbering Conventions", () => {
  it("formats receipt number as RCP-YYYY-0001", () => {
    assert.equal(formatReceiptNumber(2026, 1), "RCP-2026-0001");
    assert.equal(formatReceiptNumber(2026, 42), "RCP-2026-0042");
    assert.equal(formatReceiptNumber(2026, 9999), "RCP-2026-9999");
  });

  it("formats voucher number as VCH-YYYY-MM-0001", () => {
    assert.equal(formatVoucherNumber(2026, 11, 1), "VCH-2026-11-0001");
    assert.equal(formatVoucherNumber(2026, 9, 25), "VCH-2026-09-0025");
  });
});

describe("Business Rule 5: Non-Floating Point Monetary Math", () => {
  it("calculates exact remaining balance", () => {
    assert.equal(calculateRemaining(7000, 3500), 3500);
    assert.equal(calculateRemaining(7000, 7000), 0);
    assert.equal(calculateRemaining(7000, 8000), 0);
  });

  it("handles decimal additions without floating-point drift", () => {
    // Standard JS 0.1 + 0.2 = 0.30000000000000004
    const total = sumMoney([0.1, 0.2]);
    assert.equal(total, 0.3);
  });
});
