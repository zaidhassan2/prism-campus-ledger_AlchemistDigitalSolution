import { paymentsRepository } from "./repository.js";
import { AppError } from "../../utils/appError.js";
import { calculateRemaining, validatePositiveMoney } from "../../utils/money.js";
import { calculateVoucherStatus } from "../../utils/status.js";

function hydratePaymentWithDetails(p) {
  if (!p) return null;
  const voucher = p.voucher
    ? {
        ...p.voucher,
        remainingBalance: calculateRemaining(p.voucher.amount, p.voucher.paidAmount),
        status: calculateVoucherStatus(p.voucher),
        student: p.voucher.student || p.student,
      }
    : undefined;

  return {
    ...p,
    voucher,
    student: p.student || voucher?.student,
  };
}

export const paymentsService = {
  recordPayment: async (input, userId = null) => {
    // Validate amount
    if (!validatePositiveMoney(input.amount)) {
      throw AppError.unprocessable("Payment amount must be greater than 0");
    }

    try {
      const rpcResult = await paymentsRepository.recordPaymentAtomic({
        voucherId: input.voucherId,
        amount: Number(input.amount),
        paymentMethod: input.paymentMethod,
        paymentDate: input.paymentDate,
        notes: input.notes,
        createdBy: userId,
      });

      const { payment, voucher, student } = rpcResult;

      const remaining = calculateRemaining(voucher.amount, voucher.paidAmount);
      const status = calculateVoucherStatus(voucher);

      const hydratedVoucher = {
        ...voucher,
        remainingBalance: remaining,
        status,
        student,
      };

      return {
        ...payment,
        voucher: hydratedVoucher,
        student,
      };
    } catch (err) {
      if (err.code === "P0002" || err.message?.includes("Voucher not found")) {
        throw AppError.notFound("Voucher not found");
      }
      if (err.message?.includes("exceeds remaining balance")) {
        throw AppError.unprocessable(err.message);
      }
      if (err.message?.includes("must be greater than 0")) {
        throw AppError.unprocessable(err.message);
      }
      throw err;
    }
  },

  listPayments: async (query = {}) => {
    const { payments, total, page, limit } = await paymentsRepository.list(query);
    return {
      payments: payments.map(hydratePaymentWithDetails),
      total,
      page,
      limit,
    };
  },

  getPaymentById: async (id) => {
    const payment = await paymentsRepository.findById(id);
    if (!payment) {
      throw AppError.notFound("Payment not found");
    }
    return hydratePaymentWithDetails(payment);
  },
};
