import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "@/shared/api/query-keys";
import { vouchersApi } from "./api";

export const useVouchers = () => useQuery({ queryKey: qk.vouchers, queryFn: vouchersApi.list });
export const useMonths = (enabled = true) =>
  useQuery({ queryKey: qk.months, queryFn: vouchersApi.months, enabled });
export const useVoucherPreview = (month: string, classSection?: string, enabled = true) =>
  useQuery({
    queryKey: [...qk.vouchers, "preview", month, classSection ?? ""],
    queryFn: () => vouchersApi.previewCount(month, classSection),
    enabled,
  });
export function useGenerateVouchers() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: vouchersApi.generate,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.vouchers });
      qc.invalidateQueries({ queryKey: qk.months });
    },
  });
}
