import { z } from "zod";

export const createVariantSchema = z.object({
  sku: z.string().min(2).max(50),
  size: z.string().min(1).max(20),
  color: z.string().min(1).max(50),
  stock: z.coerce.number().min(0),
  price: z.coerce.number().min(0),
});

export const updateVariantSchema = z.object({
  stock: z.coerce.number().min(0).optional(),
  price: z.coerce.number().min(0).optional(),
  size: z.string().min(1).max(20).optional(),
  color: z.string().min(1).max(50).optional(),
});

export const bulkCreateVariantsSchema = z.object({
  variants: z.array(createVariantSchema).min(1).max(50),
});

export type CreateVariantInput = z.infer<typeof createVariantSchema>;
export type UpdateVariantInput = z.infer<typeof updateVariantSchema>;
export type BulkCreateVariantsInput = z.infer<typeof bulkCreateVariantsSchema>;
