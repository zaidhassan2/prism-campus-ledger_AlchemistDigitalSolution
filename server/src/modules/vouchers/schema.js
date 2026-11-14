import { z } from "zod";

export const listVouchersSchema = z.object({
  query: z
    .object({
      search: z.string().optional(),
      classSection: z.string().optional(),
      status: z
        .enum([
          "All",
          "all",
          "Paid",
          "paid",
          "Unpaid",
          "unpaid",
          "Pending",
          "pending",
          "Partial",
          "partial",
          "Overdue",
          "overdue",
        ])
        .optional()
        .default("All"),
      month: z.union([z.string(), z.coerce.number()]).optional(),
      year: z.coerce.number().int().optional(),
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().positive().default(500),
    })
    .optional(),
});

export const voucherParamsSchema = z.object({
  params: z.object({
    id: z.string().min(1, "Voucher ID is required"),
  }),
});

export const generateVouchersSchema = z.object({
  body: z.object({
    month: z.union([z.string(), z.coerce.number().int().min(1).max(12)]),
    year: z.coerce.number().int().min(2000).optional(),
    classSection: z.string().trim().optional(),
  }),
});
