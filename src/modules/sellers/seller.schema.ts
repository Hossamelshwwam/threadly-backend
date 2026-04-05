import { z } from "zod";

export const registerSellerSchema = z.object({
  storeName: z.string().min(2).max(80),
  description: z.string().max(1000).optional(),
  bankDetails: z.object({
    accountName: z.string().min(2),
    accountNumber: z.string().min(5),
    bankName: z.string().min(2),
  }),
});

export const updateSellerSchema = z.object({
  storeName: z.string().min(2).max(80).optional(),
  description: z.string().max(1000).optional(),
  bankDetails: z
    .object({
      accountName: z.string().min(2),
      accountNumber: z.string().min(5),
      bankName: z.string().min(2),
    })
    .optional(),
});

export const adminUpdateSellerStatusSchema = z.object({
  status: z.enum(["approved", "suspended"]),
  adminNote: z.string().max(500).optional(),
});

export type RegisterSellerInput = z.infer<typeof registerSellerSchema>;
export type UpdateSellerInput = z.infer<typeof updateSellerSchema>;
export type AdminUpdateSellerStatusInput = z.infer<
  typeof adminUpdateSellerStatusSchema
>;
