import { z } from "zod";

export const listStudentsSchema = z.object({
  query: z
    .object({
      search: z.string().optional(),
      classSection: z.string().optional(),
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().positive().default(100),
    })
    .optional(),
});

export const studentParamsSchema = z.object({
  params: z.object({
    id: z.string().min(1, "Student ID is required"),
  }),
});

export const studentInputSchema = z.object({
  id: z.string().optional(),
  fullName: z.string().trim().min(1, "Full name is required"),
  rollNumber: z.string().trim().min(1, "Roll number is required"),
  classSection: z.string().trim().min(1, "Class/Section is required"),
  monthlyFee: z.coerce.number().positive("Monthly fee must be greater than 0"),
  guardianName: z.string().trim().optional().default(""),
  guardianContact: z.string().trim().min(1, "Guardian contact is required"),
});
