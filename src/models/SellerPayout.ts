import mongoose, { Document, Schema, Types } from "mongoose";

export type PayoutStatus = "pending" | "processing" | "paid" | "rejected";

export interface ISellerPayout extends Document {
  sellerId: Types.ObjectId;
  orderId: Types.ObjectId;
  amount: number;
  platformFee: number;
  netAmount: number;
  status: PayoutStatus;
  adminNote?: string;
  processedBy?: Types.ObjectId; // admin user id
  createdAt: Date;
  updatedAt: Date;
}

const sellerPayoutSchema = new Schema<ISellerPayout>(
  {
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: "SellerProfile",
      required: true,
    },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    amount: { type: Number, required: true, min: 0 },
    platformFee: { type: Number, required: true, min: 0 },
    netAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["pending", "processing", "paid", "rejected"],
      default: "pending",
    },
    adminNote: String,
    processedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true },
);

sellerPayoutSchema.index({ sellerId: 1 });
sellerPayoutSchema.index({ orderId: 1 });
sellerPayoutSchema.index({ status: 1 });
sellerPayoutSchema.index({ createdAt: -1 });

export const SellerPayout = mongoose.model<ISellerPayout>(
  "SellerPayout",
  sellerPayoutSchema,
);
