import { studentsRepository } from "./repository.js";
import { AppError } from "../../utils/appError.js";
import { calculateVoucherStatus } from "../../utils/status.js";
import { calculateRemaining } from "../../utils/money.js";

export const studentsService = {
  listStudents: async (query = {}) => {
    return await studentsRepository.list(query);
  },

  getStudentById: async (id) => {
    const student = await studentsRepository.findById(id);
    if (!student) {
      throw AppError.notFound("Student not found");
    }

    // Include fee history by month with derived fields
    const rawVouchers = await studentsRepository.getFeeHistory(id);
    const feeHistory = rawVouchers.map((v) => {
      const monthStr = `${v.year}-${String(v.month).padStart(2, "0")}`;
      const amount = Number(v.amount);
      const paidAmount = Number(v.paid_amount || 0);
      const remaining = calculateRemaining(amount, paidAmount);
      const status = calculateVoucherStatus({
        amount,
        paidAmount,
        dueDate: v.due_date,
      });

      return {
        id: v.id,
        voucherNo: v.voucher_no,
        studentId: v.student_id,
        month: monthStr,
        monthNumber: v.month,
        year: v.year,
        amount,
        paidAmount,
        remainingBalance: remaining,
        dueDate: typeof v.due_date === "string" ? v.due_date.slice(0, 10) : v.due_date,
        status,
        createdAt: v.created_at,
      };
    });

    return {
      ...student,
      feeHistory,
    };
  },

  saveStudent: async (input) => {
    // Uniqueness validation on roll number
    const existing = await studentsRepository.findByRollNumber(input.rollNumber, input.id);
    if (existing) {
      throw AppError.conflict("Roll number already exists");
    }

    if (input.id) {
      const current = await studentsRepository.findById(input.id);
      if (!current) {
        throw AppError.notFound("Student not found");
      }
      return await studentsRepository.update(input.id, input);
    }

    return await studentsRepository.create(input);
  },

  deleteStudent: async (id) => {
    const student = await studentsRepository.findById(id);
    if (!student) {
      throw AppError.notFound("Student not found");
    }

    // Business Rule 6: Do not hard-delete students who have vouchers. Deactivate them instead.
    const hasVouchers = await studentsRepository.hasVouchers(id);
    if (hasVouchers) {
      await studentsRepository.deactivate(id);
      return {
        action: "deactivated",
        message: "Student has existing fee vouchers and was deactivated instead of deleted.",
      };
    }

    await studentsRepository.delete(id);
    return {
      action: "deleted",
      message: "Student deleted successfully.",
    };
  },
};
