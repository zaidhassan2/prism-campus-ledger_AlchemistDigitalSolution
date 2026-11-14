import { db, delay, hydrateVoucher } from "@/shared/api/mock-db";
import { voucherNumber } from "@/shared/lib/fee-utils";
import type { Voucher, VoucherRecord } from "@/shared/lib/types";

const eligible = (month: string, classSection?: string) =>
  db.students.filter((s) => (!classSection || s.classSection === classSection) && !db.vouchers.some((v) => v.studentId === s.id && v.month === month));

export const vouchersApi = {
  list: () => delay<Voucher[]>(db.vouchers.map(hydrateVoucher)),
  months: () => delay<string[]>(db.months),
  previewCount: (month: string, classSection?: string) => delay(eligible(month, classSection).length, 150),
  generate: async ({ month, classSection }: { month: string; classSection?: string | undefined }) => {
    const created: VoucherRecord[] = eligible(month, classSection).map((s, i) => ({
      id: `v${Date.now()}${i}`, voucherNo: voucherNumber(month, db.vouchers.length + i + 1),
      studentId: s.id, month, amount: s.monthlyFee, paidAmount: 0, dueDate: `${month}-10`,
    }));
    db.vouchers = [...db.vouchers, ...created];
    if (!db.months.includes(month)) db.months = [...db.months, month].sort();
    return delay({ created: created.length }, 600);
  },
};
