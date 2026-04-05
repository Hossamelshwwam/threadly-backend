import mongoose, { Document, Schema, Types } from "mongoose";

export type SellerStatus = "pending" | "approved" | "suspended";

export interface IBankDetails {
  accountName: string;
  accountNumber: string;
  bankName: string;
}

export interface ISellerProfile extends Document {
  userId: Types.ObjectId;
  storeName: string;
  storeSlug: string;
  description?: string;
  logo?: string;
  banner?: string;
  status: SellerStatus;
  bankDetails?: IBankDetails;
  rating: number;
  totalSales: number;
  adminNote?: string;
  createdAt: Date;
  updatedAt: Date;
}

const bankDetailsSchema = new Schema<IBankDetails>(
  {
    accountName: { type: String, required: true },
    accountNumber: { type: String, required: true },
    bankName: { type: String, required: true },
  },
  { _id: false },
);

const sellerProfileSchema = new Schema<ISellerProfile>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    storeName: {
      type: String,
      required: [true, "Store name is required"],
      trim: true,
      minlength: [2, "Store name must be at least 2 characters"],
      maxlength: [80, "Store name cannot exceed 80 characters"],
    },
    storeSlug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-z0-9-]+$/,
        "Slug can only contain lowercase letters, numbers, and hyphens",
      ],
    },
    description: {
      type: String,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    logo: String,
    banner: String,
    status: {
      type: String,
      enum: ["pending", "approved", "suspended"],
      default: "pending",
    },
    bankDetails: bankDetailsSchema,
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalSales: {
      type: Number,
      default: 0,
      min: 0,
    },
    adminNote: String,
  },
  { timestamps: true },
);

sellerProfileSchema.index({ userId: 1 });
sellerProfileSchema.index({ storeSlug: 1 });
sellerProfileSchema.index({ status: 1 });

export const SellerProfile = mongoose.model<ISellerProfile>(
  "SellerProfile",
  sellerProfileSchema,
);
