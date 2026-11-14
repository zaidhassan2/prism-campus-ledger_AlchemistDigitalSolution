import { useMemo } from "react";
import { monthLabel, monthTotals } from "@/shared/lib/fee-utils";
import { useMonths, useVouchers } from "@/features/vouchers/hooks";
import { usePayments } from "@/features/payments/hooks";

export function useDashboard(month: string) {
  const vq = useVouchers(),
    pq = usePayments(),
    mq = useMonths();
  const data = useMemo(() => {
    if (!vq.data || !pq.data || !mq.data) return null;
    const mv = vq.data.filter((v) => v.month === month);
    return {
      totals: monthTotals(mv),
      voucherCount: mv.length,
      defaulters: mv
        .filter((v) => v.remainingBalance > 0)
        .sort((a, b) => b.remainingBalance - a.remainingBalance),
      recentPayments: pq.data.slice(0, 6),
      chart: mq.data.map((m) => {
        const t = monthTotals(vq.data.filter((v) => v.month === m));
        return { name: monthLabel(m).slice(0, 3), Collected: t.collected, Pending: t.pending };
      }),
    };
  }, [vq.data, pq.data, mq.data, month]);
  return {
    data,
    isLoading: vq.isLoading || pq.isLoading,
    error: vq.error || pq.error,
    refetch: () => {
      vq.refetch();
      pq.refetch();
    },
  };
}
