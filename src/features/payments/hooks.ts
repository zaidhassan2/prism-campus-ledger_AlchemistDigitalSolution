import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "@/shared/api/query-keys";
import { paymentsApi } from "./api";

export const usePayments = () => useQuery({ queryKey: qk.payments, queryFn: paymentsApi.list });
export function useCreatePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: paymentsApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.payments });
      qc.invalidateQueries({ queryKey: qk.vouchers });
    },
  });
}
