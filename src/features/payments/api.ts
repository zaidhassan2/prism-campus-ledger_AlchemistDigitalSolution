import { apiClient } from "@/shared/api/client";
import type { Payment, PaymentInput } from "@/shared/lib/types";

export const paymentsApi = {
  list: async (): Promise<Payment[]> => {
    return await apiClient<Payment[]>("/payments");
  },

  create: async (input: PaymentInput): Promise<Payment> => {
    return await apiClient<Payment>("/payments", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  get: async (id: string): Promise<Payment> => {
    return await apiClient<Payment>(`/payments/${id}`);
  },
};
