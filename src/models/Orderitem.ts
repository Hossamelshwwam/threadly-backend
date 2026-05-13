import mongoose, { Document, Schema, Types } from "mongoose";

export type OrderItemStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface IOrderItem extends Document {
  orderId: Types.ObjectId;
  productId: Types.ObjectId;
  sellerId: Types.ObjectId;
  inventoryId: Types.ObjectId;
  productName: string; // snapshot
  productImage?: string; // snapshot
  size: string; // snapshot
  color: string; // snapshot
  quantity: number;
  unitPrice: number; // snapshot
  total: number;
  status: OrderItemStatus;
  trackingNumber?: string;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<IOrderItem>(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: "SellerProfile",
      required: false,
      default: null,
    },
    inventoryId: {
      type: Schema.Types.ObjectId,
      ref: "Inventory",
      required: true,
    },
    productName: { type: String, required: true },
    productImage: String,
    size: { type: String, required: true },
    color: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["pending", "processing", "shipped", "delivered", "cancelled"],
      default: "pending",
    },
    trackingNumber: String,
  },
  { timestamps: true },
);

orderItemSchema.index({ orderId: 1 });
orderItemSchema.index({ sellerId: 1 });
orderItemSchema.index({ productId: 1 });
orderItemSchema.index({ status: 1 });

export const OrderItem = mongoose.model<IOrderItem>(
  "OrderItem",
  orderItemSchema,
);
