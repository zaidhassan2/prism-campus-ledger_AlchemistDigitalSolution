import { z } from "zod";

export const createPaymentSchema = z.object({
  body: z.object({
    voucherId: z.string().min(1, "Voucher ID is required"),
    amount: z.coerce.number().positive("Payment amount must be greater than 0"),
    paymentDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Payment date must be in YYYY-MM-DD format"),
    paymentMethod: z.enum(["Cash", "Bank Transfer", "EasyPaisa/JazzCash", "EasyPaisa-JazzCash"]),
    notes: z.string().optional(),
  }),
});

export const listPaymentsSchema = z.object({
  query: z
    .object({
      from: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
      to: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
      method: z.string().optional(),
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().positive().default(100),
    })
    .optional(),
});

export const paymentParamsSchema = z.object({
  params: z.object({
    id: z.string().min(1, "Payment ID is required"),
  }),
});
