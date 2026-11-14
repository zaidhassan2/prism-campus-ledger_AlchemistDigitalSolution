import { apiClient, USE_MOCKS } from "@/shared/api/client";

export interface DashboardSummary {
  month: string;
  totalExpected: number;
  totalCollected: number;
  totalPending: number;
  defaultersCount: number;
  collectionRate: number;
  voucherCount: number;
  classWiseCollection: Array<{
    classSection: string;
    expected: number;
    collected: number;
    pending: number;
    rate: number;
  }>;
  paymentMethodSplit: Array<{
    method: string;
    amount: number;
    count: number;
  }>;
  chart: Array<{
    name: string;
    month: string;
    Collected: number;
    Pending: number;
  }>;
  recentPayments: Record<string, unknown>[];
  topDefaulters: Record<string, unknown>[];
}

export const dashboardApi = {
  getSummary: async (month?: string, year?: number): Promise<DashboardSummary> => {
    return await apiClient<DashboardSummary>("/dashboard/summary", {
      params: { month, year },
    });
  },

  getReports: async (month?: string, year?: number): Promise<DashboardSummary> => {
    return await apiClient<DashboardSummary>("/reports/summary", {
      params: { month, year },
    });
  },
};
