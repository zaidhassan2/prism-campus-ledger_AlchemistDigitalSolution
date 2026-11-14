import { db, delay, hydrateVoucher } from "@/shared/api/mock-db";
import { voucherNumber } from "@/shared/lib/fee-utils";
import { apiClient, USE_MOCKS } from "@/shared/api/client";
import type { Voucher, VoucherRecord } from "@/shared/lib/types";

const eligible = (month: string, classSection?: string) =>
  db.students.filter(
    (s) =>
      (!classSection || s.classSection === classSection) &&
      !db.vouchers.some((v) => v.studentId === s.id && v.month === month),
  );

export const vouchersApi = {
  list: async (): Promise<Voucher[]> => {
    if (USE_MOCKS) {
      return delay<Voucher[]>(db.vouchers.map(hydrateVoucher));
    }
    return await apiClient<Voucher[]>("/vouchers");
  },

  months: async (): Promise<string[]> => {
    if (USE_MOCKS) {
      return delay<string[]>(db.months);
    }
    return await apiClient<string[]>("/vouchers/months");
  },

  previewCount: async (month: string, classSection?: string): Promise<number> => {
    if (USE_MOCKS) {
      return delay(eligible(month, classSection).length, 150);
    }
    const res = await apiClient<{ eligibleCount: number }>("/vouchers/generate/preview", {
      method: "POST",
      body: JSON.stringify({ month, classSection: classSection || undefined }),
    });
    return res.eligibleCount;
  },

  generate: async ({
    month,
    classSection,
  }: {
    month: string;
    classSection?: string | undefined;
  }): Promise<{ created: number }> => {
    if (USE_MOCKS) {
      const created: VoucherRecord[] = eligible(month, classSection).map((s, i) => ({
        id: `v${Date.now()}${i}`,
        voucherNo: voucherNumber(month, db.vouchers.length + i + 1),
        studentId: s.id,
        month,
        amount: s.monthlyFee,
        paidAmount: 0,
        dueDate: `${month}-10`,
      }));
      db.vouchers = [...db.vouchers, ...created];
      if (!db.months.includes(month)) db.months = [...db.months, month].sort();
      return delay({ created: created.length }, 600);
    }

    const res = await apiClient<{ created: number }>("/vouchers/generate", {
      method: "POST",
      body: JSON.stringify({ month, classSection: classSection || undefined }),
    });
    return { created: res.created };
  },
};
