import mongoose, { Document, Schema, Types } from "mongoose";

export type ProductStatus = "draft" | "active" | "archived";

export interface IAttribute {
  key: string;
  value: string;
}

export interface IProduct extends Document {
  sellerId: Types.ObjectId;
  categoryId: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  images: string[];
  basePrice: number;
  status: ProductStatus;
  attributes: IAttribute[];
  rating: number;
  reviewCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const attributeSchema = new Schema<IAttribute>(
  {
    key: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const productSchema = new Schema<IProduct>(
  {
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: "SellerProfile",
      required: false, // allow admin-only products
      default: null,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      maxlength: [200, "Product name cannot exceed 200 characters"],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Product description is required"],
      maxlength: [5000, "Description cannot exceed 5000 characters"],
    },
    images: {
      type: [String],
      validate: {
        validator: (v: string[]) => v.length <= 8,
        message: "A product can have at most 8 images",
      },
    },
    basePrice: {
      type: Number,
      required: [true, "Base price is required"],
      min: [0, "Price cannot be negative"],
    },
    status: {
      type: String,
      enum: ["draft", "active", "archived"],
      default: "draft",
    },
    attributes: [attributeSchema],
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

productSchema.index({ sellerId: 1 });
productSchema.index({ categoryId: 1 });
productSchema.index({ status: 1 });
productSchema.index({ name: "text", description: "text" }); // full-text search
productSchema.index({ basePrice: 1 });
productSchema.index({ rating: -1 });

export const Product = mongoose.model<IProduct>("Product", productSchema);
