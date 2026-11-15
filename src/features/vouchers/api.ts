import { apiClient } from "@/shared/api/client";
import type { Voucher } from "@/shared/lib/types";

export const vouchersApi = {
  list: async (): Promise<Voucher[]> => {
    return await apiClient<Voucher[]>("/vouchers");
  },

  months: async (): Promise<string[]> => {
    return await apiClient<string[]>("/vouchers/months");
  },

  previewCount: async (month: string, classSection?: string): Promise<number> => {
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
    const res = await apiClient<{ created: number }>("/vouchers/generate", {
      method: "POST",
      body: JSON.stringify({ month, classSection: classSection || undefined }),
    });
    return { created: res.created };
  },
};
