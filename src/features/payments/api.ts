import { db, delay, hydratePayment } from "@/shared/api/mock-db";
import { receiptNumber, remainingBalance, validatePaymentAmount } from "@/shared/lib/fee-utils";
import type { Payment, PaymentInput, PaymentRecord } from "@/shared/lib/types";

export const paymentsApi = {
  list: () => delay<Payment[]>(db.payments.map(hydratePayment)),
  create: async (input: PaymentInput) => {
    const v = db.vouchers.find((x) => x.id === input.voucherId);
    if (!v) throw new Error("Voucher not found");
    const err = validatePaymentAmount(input.amount, remainingBalance(v));
    if (err) throw new Error(err);
    const rec: PaymentRecord = { ...input, id: `p${Date.now()}`, studentId: v.studentId, receiptNo: receiptNumber(Number(input.paymentDate.slice(0, 4)), db.payments.length + 1) };
    db.payments = [rec, ...db.payments];
    db.vouchers = db.vouchers.map((x) => (x.id === v.id ? { ...x, paidAmount: x.paidAmount + input.amount } : x));
    return delay(hydratePayment(rec), 500);
  },
};
