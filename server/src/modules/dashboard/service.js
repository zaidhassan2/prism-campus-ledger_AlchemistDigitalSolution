import { dashboardRepository } from "./repository.js";
import { calculateRemaining, sumMoney, toCents, fromCents } from "../../utils/money.js";
import { calculateVoucherStatus } from "../../utils/status.js";

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export const dashboardService = {
  getSummary: async ({ month: monthInput, year: yearInput } = {}) => {
    let year = yearInput ? Number(yearInput) : new Date().getFullYear();
    let month = monthInput;

    if (typeof monthInput === "string" && monthInput.includes("-")) {
      const parts = monthInput.split("-");
      year = Number(parts[0]);
      month = Number(parts[1]);
    } else if (monthInput) {
      month = Number(monthInput);
    } else {
      month = new Date().getMonth() + 1;
    }

    // 1. Fetch current month vouchers
    const rawMonthVouchers = await dashboardRepository.getVouchersForMonth(year, month);
    const monthVouchers = rawMonthVouchers.map((v) => ({
      ...v,
      remainingBalance: calculateRemaining(v.amount, v.paidAmount),
      status: calculateVoucherStatus(v),
    }));

    // 2. Financial totals avoiding floating point
    const expectedCents = monthVouchers.reduce((acc, v) => acc + toCents(v.amount), 0);
    const collectedCents = monthVouchers.reduce((acc, v) => acc + toCents(v.paidAmount), 0);
    const pendingCents = expectedCents - collectedCents;

    const totalExpected = fromCents(expectedCents);
    const totalCollected = fromCents(collectedCents);
    const totalPending = fromCents(Math.max(0, pendingCents));
    const collectionRate =
      expectedCents > 0 ? Math.round((collectedCents / expectedCents) * 100) : 0;

    // 3. Defaulters (remaining balance > 0)
    const defaulters = monthVouchers
      .filter((v) => v.remainingBalance > 0)
      .sort((a, b) => b.remainingBalance - a.remainingBalance);

    const defaultersCount = defaulters.length;
    const topDefaulters = defaulters.slice(0, 5);

    // 4. Class-wise collection breakdown
    const classMap = new Map();
    monthVouchers.forEach((v) => {
      const cls = v.student?.classSection || "Unassigned";
      if (!classMap.has(cls)) {
        classMap.set(cls, { classSection: cls, expCents: 0, colCents: 0 });
      }
      const entry = classMap.get(cls);
      entry.expCents += toCents(v.amount);
      entry.colCents += toCents(v.paidAmount);
    });

    const classWiseCollection = Array.from(classMap.values())
      .map((c) => ({
        classSection: c.classSection,
        expected: fromCents(c.expCents),
        collected: fromCents(c.colCents),
        pending: fromCents(Math.max(0, c.expCents - c.colCents)),
        rate: c.expCents > 0 ? Math.round((c.colCents / c.expCents) * 100) : 0,
      }))
      .sort((a, b) => a.classSection.localeCompare(b.classSection));

    // 5. Payment method split
    const monthPayments = await dashboardRepository.getPaymentsForMonth(year, month);
    const methodMap = new Map();
    monthPayments.forEach((p) => {
      const m = p.paymentMethod || "Other";
      if (!methodMap.has(m)) {
        methodMap.set(m, { method: m, amtCents: 0, count: 0 });
      }
      const item = methodMap.get(m);
      item.amtCents += toCents(p.amount);
      item.count += 1;
    });

    const paymentMethodSplit = Array.from(methodMap.values()).map((item) => ({
      method: item.method,
      amount: fromCents(item.amtCents),
      count: item.count,
    }));

    // 6. Recent payments (top 5)
    const recentPayments = await dashboardRepository.getRecentPayments(5);

    // 7. Chart data: last 3-6 months collected vs pending
    const allVouchers = await dashboardRepository.getAllVouchers();
    const monthsGrouped = new Map();
    allVouchers.forEach((v) => {
      const mKey = `${v.year}-${String(v.monthNumber).padStart(2, "0")}`;
      if (!monthsGrouped.has(mKey)) {
        monthsGrouped.set(mKey, {
          month: mKey,
          year: v.year,
          monthNum: v.monthNumber,
          exp: 0,
          col: 0,
        });
      }
      const g = monthsGrouped.get(mKey);
      g.exp += toCents(v.amount);
      g.col += toCents(v.paidAmount);
    });

    const chart = Array.from(monthsGrouped.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6)
      .map((g) => ({
        name: MONTH_NAMES[(g.monthNum - 1) % 12],
        month: g.month,
        Collected: fromCents(g.col),
        Pending: fromCents(Math.max(0, g.exp - g.col)),
      }));

    return {
      month: `${year}-${String(month).padStart(2, "0")}`,
      totalExpected,
      totalCollected,
      totalPending,
      defaultersCount,
      collectionRate,
      voucherCount: monthVouchers.length,
      classWiseCollection,
      paymentMethodSplit,
      chart,
      recentPayments,
      topDefaulters,
    };
  },

  getReportSummary: async (params) => {
    return await dashboardService.getSummary(params);
  },
};
