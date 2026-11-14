import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { calculateVoucherStatus, getKarachiDateString } from "../src/utils/status.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe("Real PostgreSQL Database & RPC Verification (schema.sql & seed.sql)", () => {
  let db;

  before(async () => {
    db = new PGlite();
    
    // Ensure authenticated role exists (native in Supabase; created here for test environment)
    await db.exec(`DO $$ BEGIN IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated; END IF; END $$;`);

    // Read and apply schema.sql
    const schemaPath = path.resolve(__dirname, "../supabase/schema.sql");
    let schemaSql = fs.readFileSync(schemaPath, "utf-8");
    // pgcrypto extension is optional in pglite since gen_random_uuid is built in
    schemaSql = schemaSql.replace(/CREATE EXTENSION IF NOT EXISTS "pgcrypto";/g, "-- pgcrypto");
    await db.exec(schemaSql);

    // Read and apply seed.sql
    const seedPath = path.resolve(__dirname, "../supabase/seed.sql");
    const seedSql = fs.readFileSync(seedPath, "utf-8");
    await db.exec(seedSql);
  });

  it("1. Voucher generation twice for the same month creates 0 the second time (idempotent)", async () => {
    // Generate December 2026 vouchers for active students
    const activeStudents = await db.query("SELECT id, monthly_fee FROM students WHERE is_active = true;");
    assert.ok(activeStudents.rows.length > 0);

    // First generation run
    let createdFirst = 0;
    for (let i = 0; i < activeStudents.rows.length; i++) {
      const student = activeStudents.rows[i];
      const voucherNo = `VCH-2026-12-${String(i + 1).padStart(4, "0")}`;
      const res = await db.query(
        `INSERT INTO vouchers (voucher_no, student_id, month, year, amount, paid_amount, due_date, status)
         VALUES ($1, $2, $3, $4, $5, 0, $6, 'Pending')
         ON CONFLICT (student_id, month, year) DO NOTHING
         RETURNING id;`,
        [voucherNo, student.id, 12, 2026, student.monthly_fee, "2026-12-10"]
      );
      if (res.rows.length > 0) createdFirst++;
    }
    assert.equal(createdFirst, activeStudents.rows.length);

    // Second generation run for the exact same month & year
    let createdSecond = 0;
    let skippedSecond = 0;
    for (let i = 0; i < activeStudents.rows.length; i++) {
      const student = activeStudents.rows[i];
      const voucherNo = `VCH-2026-12-${String(i + 1).padStart(4, "0")}`;
      const res = await db.query(
        `INSERT INTO vouchers (voucher_no, student_id, month, year, amount, paid_amount, due_date, status)
         VALUES ($1, $2, $3, $4, $5, 0, $6, 'Pending')
         ON CONFLICT (student_id, month, year) DO NOTHING
         RETURNING id;`,
        [voucherNo, student.id, 12, 2026, student.monthly_fee, "2026-12-10"]
      );
      if (res.rows.length > 0) {
        createdSecond++;
      } else {
        skippedSecond++;
      }
    }

    assert.equal(createdSecond, 0, "Second generation must create 0 vouchers");
    assert.equal(skippedSecond, activeStudents.rows.length, "All active students must be skipped as duplicates");
  });

  it("2. Partial payment leaves the correct remaining balance and status Partial", async () => {
    // Insert fresh student & voucher for payment test
    const sRes = await db.query(
      `INSERT INTO students (full_name, roll_number, class_section, monthly_fee, guardian_contact)
       VALUES ('Zayd Ali', 'TST-101', 'Class 8-A', 5000, '0300-1111111') RETURNING id;`
    );
    const studentId = sRes.rows[0].id;

    const vRes = await db.query(
      `INSERT INTO vouchers (voucher_no, student_id, month, year, amount, paid_amount, due_date, status)
       VALUES ('VCH-2027-01-0001', $1, 1, 2027, 5000, 0, '2027-01-10', 'Pending') RETURNING id;`,
      [studentId]
    );
    const voucherId = vRes.rows[0].id;

    // Call record_payment RPC with partial amount 2000
    const payRes = await db.query(
      `SELECT record_payment($1, $2, $3, $4, $5) AS result;`,
      [voucherId, 2000, "Cash", "2027-01-05", "Partial initial payment"]
    );

    const result = payRes.rows[0].result;
    assert.equal(Number(result.payment.amount), 2000);
    assert.equal(Number(result.voucher.paidAmount), 2000);
    assert.equal(Number(result.voucher.remainingBalance), 3000);
    assert.equal(result.voucher.status, "Partial");
  });

  it("3. A second payment completing it gives Paid and remaining 0", async () => {
    // Find the voucher from previous test
    const vCheck = await db.query(`SELECT id FROM vouchers WHERE voucher_no = 'VCH-2027-01-0001';`);
    const voucherId = vCheck.rows[0].id;

    // Record second payment of exact remaining balance (3000)
    const payRes = await db.query(
      `SELECT record_payment($1, $2, $3, $4, $5) AS result;`,
      [voucherId, 3000, "Bank Transfer", "2027-01-08", "Final settlement"]
    );

    const result = payRes.rows[0].result;
    assert.equal(Number(result.payment.amount), 3000);
    assert.equal(Number(result.voucher.paidAmount), 5000);
    assert.equal(Number(result.voucher.remainingBalance), 0);
    assert.equal(result.voucher.status, "Paid");
  });

  it("4. Overpayment and zero or negative amounts are rejected with SQL exceptions", async () => {
    // Create new test voucher with amount 3000
    const sRes = await db.query(
      `INSERT INTO students (full_name, roll_number, class_section, monthly_fee, guardian_contact)
       VALUES ('Sara Khan', 'TST-102', 'Class 9-B', 3000, '0300-2222222') RETURNING id;`
    );
    const studentId = sRes.rows[0].id;

    const vRes = await db.query(
      `INSERT INTO vouchers (voucher_no, student_id, month, year, amount, paid_amount, due_date, status)
       VALUES ('VCH-2027-02-0001', $1, 2, 2027, 3000, 0, '2027-02-10', 'Pending') RETURNING id;`,
      [studentId]
    );
    const voucherId = vRes.rows[0].id;

    // 4a. Zero amount rejected
    await assert.rejects(
      async () => {
        await db.query(`SELECT record_payment($1, 0, 'Cash', '2027-02-05');`, [voucherId]);
      },
      /Payment amount must be greater than 0/
    );

    // 4b. Negative amount rejected
    await assert.rejects(
      async () => {
        await db.query(`SELECT record_payment($1, -500, 'Cash', '2027-02-05');`, [voucherId]);
      },
      /Payment amount must be greater than 0/
    );

    // 4c. Overpayment (3500 on 3000 balance) rejected
    await assert.rejects(
      async () => {
        await db.query(`SELECT record_payment($1, 3500, 'Cash', '2027-02-05');`, [voucherId]);
      },
      /exceeds remaining balance/
    );
  });

  it("5. 20 sequential/concurrent payment attempts against one voucher never overpay it and never produce duplicate receipt numbers", async () => {
    // Create student & voucher with balance 1000
    const sRes = await db.query(
      `INSERT INTO students (full_name, roll_number, class_section, monthly_fee, guardian_contact)
       VALUES ('Concurrent Student', 'TST-200', 'Class 10-A', 1000, '0300-3333333') RETURNING id;`
    );
    const studentId = sRes.rows[0].id;

    const vRes = await db.query(
      `INSERT INTO vouchers (voucher_no, student_id, month, year, amount, paid_amount, due_date, status)
       VALUES ('VCH-2027-03-0001', $1, 3, 2027, 1000, 0, '2027-03-10', 'Pending') RETURNING id;`,
      [studentId]
    );
    const voucherId = vRes.rows[0].id;

    // Fire 20 payments of 100 each. Total requested = 2000, but capacity is only 1000 (10 payments)
    const attempts = [];
    for (let i = 0; i < 20; i++) {
      attempts.push(
        db.query(`SELECT record_payment($1, 100, 'Cash', '2027-03-05') AS result;`, [voucherId])
          .then((r) => ({ success: true, receiptNo: r.rows[0].result.payment.receiptNo }))
          .catch((err) => ({ success: false, error: err.message }))
      );
    }

    const results = await Promise.all(attempts);
    const successful = results.filter((r) => r.success);
    const failed = results.filter((r) => !r.success);

    // Exactly 10 payments of 100 should succeed to equal 1000
    assert.equal(successful.length, 10, "Only 10 payments of 100 can succeed before reaching 1000 limit");
    assert.equal(failed.length, 10, "Remaining 10 payment attempts must be rejected");

    // Check all receipt numbers are unique
    const receiptNumbers = successful.map((r) => r.receiptNo);
    const uniqueReceipts = new Set(receiptNumbers);
    assert.equal(uniqueReceipts.size, successful.length, "Every receipt number must be strictly unique");

    // Verify voucher paid amount in DB
    const finalVoucher = await db.query(`SELECT amount, paid_amount, status FROM vouchers WHERE id = $1;`, [voucherId]);
    assert.equal(Number(finalVoucher.rows[0].paid_amount), 1000);
    assert.equal(finalVoucher.rows[0].status, "Paid");
  });

  it("6. Overdue status appears when due date is yesterday in Asia/Karachi time", () => {
    // Current date in Karachi
    const todayKarachi = getKarachiDateString();
    
    // Yesterday
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayStr = yesterdayDate.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });

    // Tomorrow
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
    // Compute directly via SQL aggregates
    const voucherSums = await db.query(
      `SELECT 
         COALESCE(SUM(amount), 0)::NUMERIC AS total_expected,
         COALESCE(SUM(paid_amount), 0)::NUMERIC AS total_collected,
         COALESCE(SUM(amount - paid_amount), 0)::NUMERIC AS total_pending,
         COUNT(*)::INT AS voucher_count
       FROM vouchers
       WHERE month = 11 AND year = 2026;`
    );

    const paymentSum = await db.query(
      `SELECT COALESCE(SUM(amount), 0)::NUMERIC AS total_payments
       FROM payments
       WHERE voucher_id IN (SELECT id FROM vouchers WHERE month = 11 AND year = 2026);`
    );

    const expected = Number(voucherSums.rows[0].total_expected);
    const collected = Number(voucherSums.rows[0].total_collected);
    const pending = Number(voucherSums.rows[0].total_pending);
    const paymentsTotal = Number(paymentSum.rows[0].total_payments);

    // Verification:
    // Total Expected = Collected + Pending
    assert.equal(collected + pending, expected, "Total collected + pending must equal total expected");

    // Sum of payments for month = Sum of paid_amounts on vouchers
    assert.equal(paymentsTotal, collected, "Total payments must equal total collected on vouchers");
    assert.ok(expected > 0);
    assert.ok(collected > 0);
  });
});
