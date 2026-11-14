// In-memory mock backend. Replace feature api.ts files with real HTTP calls; components stay untouched.
import { mockPayments, mockStudents, mockVouchers, MONTHS, TODAY } from "./mock-data";
import { toVoucher } from "@/shared/lib/fee-utils";
import type { Payment, PaymentRecord, Voucher, VoucherRecord } from "@/shared/lib/types";

export const db = {
  students: [...mockStudents],
  vouchers: [...mockVouchers],
  payments: [...mockPayments],
  months: [...MONTHS],
  today: TODAY,
};

export const delay = <T>(value: T, ms = 350) =>
  new Promise<T>((r) => setTimeout(() => r(structuredClone(value)), ms));

export function hydrateVoucher(r: VoucherRecord): Voucher {
  const s = db.students.find((x) => x.id === r.studentId)!;
  return toVoucher(r, s, db.today);
}
export function hydratePayment(p: PaymentRecord): Payment {
  const v = hydrateVoucher(db.vouchers.find((x) => x.id === p.voucherId)!);
  return { ...p, voucher: v, student: v.student };
}
