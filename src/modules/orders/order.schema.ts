import { z } from "zod";

const shippingAddressSchema = z.object({
  fullName: z.string().min(2).max(100),
  street: z.string().min(2).max(200),
  city: z.string().min(2).max(100),
  state: z.string().optional(),
  postalCode: z.string().min(2).max(20),
  country: z.string().min(2).max(100),
  phone: z.string().optional(),
});

export const placeOrderSchema = z.object({
  shippingAddress: shippingAddressSchema,
  paymentMethod: z.enum(["credit_card", "cash_on_delivery"]),
});

export const updateOrderItemStatusSchema = z.object({
  status: z.enum(["processing", "shipped", "delivered", "cancelled"]),
  trackingNumber: z.string().optional(),
});

export const adminUpdateOrderSchema = z.object({
  paymentStatus: z.enum(["unpaid", "paid", "refunded"]).optional(),
  status: z
    .enum([
      "pending",
      "confirmed",
      "partially_shipped",
      "shipped",
      "delivered",
      "cancelled",
    ])
    .optional(),
});

export const listOrdersQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  status: z.string().optional(),
  paymentStatus: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;
export type UpdateOrderItemStatusInput = z.infer<
  typeof updateOrderItemStatusSchema
>;
export type AdminUpdateOrderInput = z.infer<typeof adminUpdateOrderSchema>;
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
