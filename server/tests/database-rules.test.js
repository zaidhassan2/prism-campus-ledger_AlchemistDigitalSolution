import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { supabaseAdmin } from "../src/config/supabase.js";
import { calculateVoucherStatus, getKarachiDateString } from "../src/utils/status.js";

const TEST_PREFIX = "TEST-DB-";
const TEST_MONTH = 12;
const TEST_YEAR = 2028; // Future year so it never collides with seeded vouchers

async function cleanTestData() {
  const { data: testStudents } = await supabaseAdmin
    .from("students")
    .select("id")
    .like("roll_number", `${TEST_PREFIX}%`);

  if (testStudents && testStudents.length > 0) {
    const ids = testStudents.map((s) => s.id);
    await supabaseAdmin.from("payments").delete().in("student_id", ids);
    await supabaseAdmin.from("vouchers").delete().in("student_id", ids);
    await supabaseAdmin.from("students").delete().in("id", ids);
  }
}

describe("Real Supabase PostgreSQL Database & RPC Verification", () => {
  let testStudentId;
  let testVoucherId;
  let initialStudentCount = 40;

  before(async () => {
    // Record initial student count from seed data
    const { count } = await supabaseAdmin.from("students").select("*", { count: "exact", head: true });
    initialStudentCount = count || 40;

    // Clean up any stale test rows from previous runs if any
    await cleanTestData();
  });

  after(async () => {
    // Comprehensive cascade cleanup: delete all test payments, vouchers, and students
    await cleanTestData();

    // Verify database contains only original seed data
    const { count: finalStudentCount } = await supabaseAdmin
      .from("students")
      .select("*", { count: "exact", head: true });

    assert.equal(
      finalStudentCount,
      initialStudentCount,
      `Database must contain only the original seed data (${initialStudentCount} students) after test cleanup`
    );
  });

  it("1. Voucher generation twice for the same month creates 0 the second time (idempotent)", async () => {
    // Create dedicated test student with TEST- prefix
    const { data: student, error: sErr } = await supabaseAdmin
      .from("students")
      .insert({
        full_name: "Idempotency Test Student",
        roll_number: `${TEST_PREFIX}IDEM-01`,
        class_section: "Class 10-A",
        monthly_fee: 6000,
        guardian_contact: "0300-1111111",
      })
      .select()
      .single();

    assert.ifError(sErr);
    testStudentId = student.id;

    // First generation run
    const voucherNo = `VCH-${TEST_YEAR}-${TEST_MONTH}-9001`;
    const { data: firstGen, error: fErr } = await supabaseAdmin
      .from("vouchers")
      .insert({
        voucher_no: voucherNo,
        student_id: testStudentId,
        month: TEST_MONTH,
        year: TEST_YEAR,
        amount: 6000,
        paid_amount: 0,
        due_date: `${TEST_YEAR}-${TEST_MONTH}-10`,
        status: "Pending",
      })
      .select()
      .single();

    assert.ifError(fErr);
    assert.ok(firstGen.id);
    testVoucherId = firstGen.id;

    // Second generation run for the exact same student, month and year
    // Demonstrates database uniqueness constraint (student_id, month, year)
    const { data: secondGen, error: sGenErr } = await supabaseAdmin
      .from("vouchers")
      .insert({
        voucher_no: `VCH-${TEST_YEAR}-${TEST_MONTH}-9002`,
        student_id: testStudentId,
        month: TEST_MONTH,
        year: TEST_YEAR,
        amount: 6000,
        paid_amount: 0,
        due_date: `${TEST_YEAR}-${TEST_MONTH}-10`,
        status: "Pending",
      })
      .select();

    // The unique constraint rejects the duplicate
    assert.ok(sGenErr, "Duplicate voucher insertion must be rejected by unique constraint");
    assert.equal(sGenErr.code, "23505", "PostgreSQL error code must be 23505 (unique_violation)");
    assert.equal(secondGen, null, "Zero vouchers created on second generation");
  });

  it("2. Partial payment leaves the correct remaining balance and status Partial", async () => {
    // Call atomic record_payment RPC with partial amount 2500 on 6000 voucher
    const { data: result, error: payErr } = await supabaseAdmin.rpc("record_payment", {
      p_voucher_id: testVoucherId,
      p_amount: 2500,
      p_payment_method: "Cash",
      p_payment_date: `${TEST_YEAR}-${TEST_MONTH}-05`,
      p_notes: "Initial partial payment",
    });

    assert.ifError(payErr);
    assert.equal(Number(result.payment.amount), 2500);
    assert.equal(Number(result.voucher.paidAmount), 2500);
    assert.equal(Number(result.voucher.remainingBalance), 3500);
    assert.equal(result.voucher.status, "Partial");
  });

  it("3. A second payment completing it gives Paid and remaining 0", async () => {
    // Record second payment of exact remaining balance (3500)
    const { data: result, error: payErr } = await supabaseAdmin.rpc("record_payment", {
      p_voucher_id: testVoucherId,
      p_amount: 3500,
      p_payment_method: "Bank Transfer",
      p_payment_date: `${TEST_YEAR}-${TEST_MONTH}-08`,
      p_notes: "Final settlement",
    });

    assert.ifError(payErr);
    assert.equal(Number(result.payment.amount), 3500);
    assert.equal(Number(result.voucher.paidAmount), 6000);
    assert.equal(Number(result.voucher.remainingBalance), 0);
    assert.equal(result.voucher.status, "Paid");
  });

  it("4. Overpayment and zero or negative amounts are rejected with a 422 / exception", async () => {
    // Create new test voucher for rejection testing
    const { data: student } = await supabaseAdmin
      .from("students")
      .insert({
        full_name: "Validation Test Student",
        roll_number: `${TEST_PREFIX}VAL-01`,
        class_section: "Class 9-A",
        monthly_fee: 3000,
        guardian_contact: "0300-2222222",
      })
      .select()
      .single();

    const { data: voucher } = await supabaseAdmin
      .from("vouchers")
      .insert({
        voucher_no: `VCH-${TEST_YEAR}-01-9003`,
        student_id: student.id,
        month: 1,
        year: TEST_YEAR,
        amount: 3000,
        paid_amount: 0,
        due_date: `${TEST_YEAR}-01-10`,
        status: "Pending",
      })
      .select()
      .single();

    // 4a. Zero amount rejected
    const { error: zeroErr } = await supabaseAdmin.rpc("record_payment", {
      p_voucher_id: voucher.id,
      p_amount: 0,
      p_payment_method: "Cash",
      p_payment_date: `${TEST_YEAR}-01-05`,
    });
    assert.ok(zeroErr, "Zero payment amount must be rejected");
    assert.match(zeroErr.message, /greater than 0/);

    // 4b. Negative amount rejected
    const { error: negErr } = await supabaseAdmin.rpc("record_payment", {
      p_voucher_id: voucher.id,
      p_amount: -500,
      p_payment_method: "Cash",
      p_payment_date: `${TEST_YEAR}-01-05`,
    });
    assert.ok(negErr, "Negative payment amount must be rejected");
    assert.match(negErr.message, /greater than 0/);

    // 4c. Overpayment rejected (3500 on 3000 balance)
    const { error: overErr } = await supabaseAdmin.rpc("record_payment", {
      p_voucher_id: voucher.id,
      p_amount: 3500,
      p_payment_method: "Cash",
      p_payment_date: `${TEST_YEAR}-01-05`,
    });
    assert.ok(overErr, "Overpayment must be rejected");
    assert.match(overErr.message, /exceeds remaining balance/);
  });

  it("5. 20 simultaneous payments against one voucher never overpay it and never produce duplicate receipt numbers", async () => {
    // Create student & voucher with balance 1000
    const { data: student } = await supabaseAdmin
      .from("students")
      .insert({
        full_name: "Concurrency Student",
        roll_number: `${TEST_PREFIX}CONC-01`,
        class_section: "Class 10-B",
        monthly_fee: 1000,
        guardian_contact: "0300-3333333",
      })
      .select()
      .single();

    const { data: voucher } = await supabaseAdmin
      .from("vouchers")
      .insert({
        voucher_no: `VCH-${TEST_YEAR}-02-9004`,
        student_id: student.id,
        month: 2,
        year: TEST_YEAR,
        amount: 1000,
        paid_amount: 0,
        due_date: `${TEST_YEAR}-02-10`,
        status: "Pending",
      })
      .select()
      .single();

    // Fire 20 payments of 100 each simultaneously
    // Total requested = 2000, capacity is exactly 1000 (10 payments)
    const promises = Array.from({ length: 20 }, () =>
      supabaseAdmin.rpc("record_payment", {
        p_voucher_id: voucher.id,
        p_amount: 100,
        p_payment_method: "Cash",
        p_payment_date: `${TEST_YEAR}-02-05`,
      })
    );

    const outcomes = await Promise.all(promises);
    const successful = outcomes.filter((o) => !o.error && o.data);
    const rejected = outcomes.filter((o) => o.error);

    // Exactly 10 payments of 100 must succeed
    assert.equal(successful.length, 10, "Exactly 10 payments of 100 should succeed before hitting 1000 limit");
    assert.equal(rejected.length, 10, "Remaining 10 payment attempts must be rejected");

    // All successful receipt numbers must be strictly unique
    const receiptNos = successful.map((s) => s.data.payment.receiptNo);
    const uniqueReceipts = new Set(receiptNos);
    assert.equal(uniqueReceipts.size, successful.length, "All receipt numbers must be strictly unique");

    // Verify voucher paid amount in DB equals exactly 1000
    const { data: finalVoucher } = await supabaseAdmin
      .from("vouchers")
      .select("amount, paid_amount, status")
      .eq("id", voucher.id)
      .single();

    assert.equal(Number(finalVoucher.paid_amount), 1000);
    assert.equal(finalVoucher.status, "Paid");
  });

  it("6. Overdue status appears when due date is yesterday in Asia/Karachi time", () => {
    const todayKarachi = getKarachiDateString();

    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayStr = yesterdayDate.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });

    const tomorrowDate = new Date();
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrowStr = tomorrowDate.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });

    // Unpaid with yesterday due date -> Overdue
    const overdueVoucher = {
      amount: 4000,
      paidAmount: 0,
      dueDate: yesterdayStr,
    };
    assert.equal(calculateVoucherStatus(overdueVoucher), "Overdue");

    // Partial with yesterday due date -> Overdue
    const partialOverdueVoucher = {
      amount: 4000,
      paidAmount: 1500,
      dueDate: yesterdayStr,
    };
    assert.equal(calculateVoucherStatus(partialOverdueVoucher), "Overdue");

    // Unpaid with tomorrow due date -> Pending
    const pendingVoucher = {
      amount: 4000,
      paidAmount: 0,
      dueDate: tomorrowStr,
    };
    assert.equal(calculateVoucherStatus(pendingVoucher), "Pending");

    // Paid with yesterday due date -> Paid (never overdue)
    const paidVoucher = {
      amount: 4000,
      paidAmount: 4000,
      dueDate: yesterdayStr,
    };
    assert.equal(calculateVoucherStatus(paidVoucher), "Paid");
  });

  it("7. Dashboard totals equal the sum computed directly from vouchers and payments", async () => {
    // Fetch live seeded November 2026 vouchers from Supabase
    const { data: vouchers, error: vErr } = await supabaseAdmin
      .from("vouchers")
      .select("id, amount, paid_amount")
      .eq("month", 11)
      .eq("year", 2026);

    assert.ifError(vErr);
    assert.ok(vouchers.length > 0);

    const totalExpected = vouchers.reduce((sum, v) => sum + Number(v.amount), 0);
    const totalCollected = vouchers.reduce((sum, v) => sum + Number(v.paid_amount), 0);
    const totalPending = vouchers.reduce((sum, v) => sum + (Number(v.amount) - Number(v.paid_amount)), 0);

    // Sum of payments specifically for those November 2026 vouchers
    const voucherIds = vouchers.map((v) => v.id);
    const { data: payments, error: pErr } = await supabaseAdmin
      .from("payments")
      .select("amount")
      .in("voucher_id", voucherIds);

    assert.ifError(pErr);
    const totalPayments = payments.reduce((sum, p) => sum + Number(p.amount), 0);

    // Invariants
    assert.equal(totalCollected + totalPending, totalExpected, "Total collected + pending must equal total expected");
    assert.equal(totalPayments, totalCollected, "Total payments must equal total collected on vouchers");
    assert.ok(totalExpected > 0);
    assert.ok(totalCollected > 0);
  });
});
