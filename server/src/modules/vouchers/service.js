import { vouchersRepository } from "./repository.js";
import { AppError } from "../../utils/appError.js";
import { calculateVoucherStatus } from "../../utils/status.js";
import { calculateRemaining } from "../../utils/money.js";
import { formatVoucherNumber } from "../../utils/receiptNumber.js";

function parseMonthYear(monthInput, yearInput) {
  let year = yearInput ? Number(yearInput) : new Date().getFullYear();
  let month = monthInput;

  if (typeof monthInput === "string" && monthInput.includes("-")) {
    const parts = monthInput.split("-");
    year = Number(parts[0]);
    month = Number(parts[1]);
  } else {
    month = Number(monthInput);
  }

  if (isNaN(month) || month < 1 || month > 12) {
    throw AppError.badRequest(
      "Invalid month. Month must be between 1 and 12, or in YYYY-MM format.",
    );
  }
  if (isNaN(year) || year < 2000) {
    throw AppError.badRequest("Invalid year. Year must be 2000 or later.");
  }

  return { month, year };
}

function hydrateVoucherWithCalculations(v) {
  const remaining = calculateRemaining(v.amount, v.paidAmount);
  const status = calculateVoucherStatus(v);

  return {
    ...v,
    remainingBalance: remaining,
    status,
  };
}

export const vouchersService = {
  listVouchers: async (query = {}) => {
    let monthNum = undefined;
    let yearNum = query.year ? Number(query.year) : undefined;

    if (query.month && query.month !== "all") {
      const parsed = parseMonthYear(query.month, query.year);
      monthNum = parsed.month;
      yearNum = parsed.year;
    }

    const { vouchers, total, page, limit } = await vouchersRepository.list({
      search: query.search,
      classSection: query.classSection,
      month: monthNum,
      year: yearNum,
      page: query.page,
      limit: query.limit,
    });

    let hydrated = vouchers.map(hydrateVoucherWithCalculations);

    // Apply status filter if specified (case-insensitive)
    if (query.status && query.status.toLowerCase() !== "all") {
      const filterStatus = query.status.toLowerCase();
      if (filterStatus === "paid") {
        hydrated = hydrated.filter((v) => v.status === "Paid");
      } else if (filterStatus === "unpaid") {
        hydrated = hydrated.filter((v) => v.status !== "Paid");
      } else {
        hydrated = hydrated.filter((v) => v.status.toLowerCase() === filterStatus);
      }
    }

    return {
      vouchers: hydrated,
      total: hydrated.length !== vouchers.length ? hydrated.length : total,
      page,
      limit,
    };
  },

  getVoucherById: async (id) => {
    const voucher = await vouchersRepository.findById(id);
    if (!voucher) {
      throw AppError.notFound("Voucher not found");
    }
    return hydrateVoucherWithCalculations(voucher);
  },

  previewGeneration: async ({ month: monthInput, year: yearInput, classSection }) => {
    const { month, year } = parseMonthYear(monthInput, yearInput);
    const existingStudentIds = await vouchersRepository.getExistingStudentIdsForMonth(month, year);
    const activeStudents = await vouchersRepository.getActiveStudents(classSection);

    const eligible = activeStudents.filter((s) => !existingStudentIds.has(s.id));

    return {
      eligibleCount: eligible.length,
      skippedCount: activeStudents.length - eligible.length,
      totalActiveStudents: activeStudents.length,
      month: `${year}-${String(month).padStart(2, "0")}`,
    };
  },

  generateMonthlyVouchers: async ({ month: monthInput, year: yearInput, classSection }) => {
    const { month, year } = parseMonthYear(monthInput, yearInput);

    // Business Rule 2:
    // Create vouchers only for active students who do not already have one for that month (skip duplicates, never fail the whole request).
    const existingStudentIds = await vouchersRepository.getExistingStudentIdsForMonth(month, year);
    const activeStudents = await vouchersRepository.getActiveStudents(classSection);

    const studentsToCreate = activeStudents.filter((s) => !existingStudentIds.has(s.id));
    const skippedCount = activeStudents.length - studentsToCreate.length;

    if (studentsToCreate.length === 0) {
      return {
        created: 0,
        skipped: skippedCount,
        message:
          "No new vouchers created; all eligible students already have vouchers for this month.",
        vouchers: [],
      };
    }

    const currentCount = await vouchersRepository.getVoucherCountForMonth(year, month);
    const mm = String(month).padStart(2, "0");
    const dueDate = `${year}-${mm}-10`;

    const newVouchers = studentsToCreate.map((student, idx) => {
      const seq = currentCount + idx + 1;
      const voucherNo = formatVoucherNumber(year, month, seq);

      return {
        voucherNo,
        studentId: student.id,
        monthNumber: month,
        year,
        amount: student.monthlyFee,
        dueDate,
        status: "Pending",
      };
    });

    const createdRows = await vouchersRepository.insertBatch(newVouchers);

    return {
      created: createdRows.length,
      skipped: skippedCount,
      vouchers: createdRows.map(hydrateVoucherWithCalculations),
    };
  },

  getMonths: async () => {
    return await vouchersRepository.getDistinctMonths();
  },
};
