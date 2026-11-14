import { db, delay, hydratePayment } from "@/shared/api/mock-db";
import { receiptNumber, remainingBalance, validatePaymentAmount } from "@/shared/lib/fee-utils";
import { apiClient, USE_MOCKS } from "@/shared/api/client";
import type { Payment, PaymentInput, PaymentRecord } from "@/shared/lib/types";

export const paymentsApi = {
  list: async (): Promise<Payment[]> => {
    if (USE_MOCKS) {
      return delay<Payment[]>(db.payments.map(hydratePayment));
    }
    return await apiClient<Payment[]>("/payments");
  },

  create: async (input: PaymentInput): Promise<Payment> => {
    if (USE_MOCKS) {
      const v = db.vouchers.find((x) => x.id === input.voucherId);
      if (!v) throw new Error("Voucher not found");
      const err = validatePaymentAmount(input.amount, remainingBalance(v));
      if (err) throw new Error(err);
      const rec: PaymentRecord = {
        ...input,
        id: `p${Date.now()}`,
        studentId: v.studentId,
        receiptNo: receiptNumber(Number(input.paymentDate.slice(0, 4)), db.payments.length + 1),
      };
      db.payments = [rec, ...db.payments];
      db.vouchers = db.vouchers.map((x) =>
        x.id === v.id ? { ...x, paidAmount: x.paidAmount + input.amount } : x,
      );
      return delay(hydratePayment(rec), 500);
    }

    return await apiClient<Payment>("/payments", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  get: async (id: string): Promise<Payment> => {
    if (USE_MOCKS) {
      const p = db.payments.find((x) => x.id === id);
      if (!p) throw new Error("Payment not found");
      return delay(hydratePayment(p));
    }
    return await apiClient<Payment>(`/payments/${id}`);
  },
};
