import mongoose, { Document, Schema, Types } from "mongoose";

export interface IReview extends Document {
  productId: Types.ObjectId;
  buyerId: Types.ObjectId;
  orderItemId: Types.ObjectId;
  rating: number;
  comment: string;
  images: string[];
  verified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    buyerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    orderItemId: {
      type: Schema.Types.ObjectId,
      ref: "OrderItem",
      required: true,
      unique: true,
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, maxlength: 2000 },
    images: {
      type: [String],
      validate: {
        validator: (v: string[]) => v.length <= 5,
        message: "Max 5 images",
      },
    },
    verified: { type: Boolean, default: false },
  },
  { timestamps: true },
);

reviewSchema.index({ productId: 1 });
reviewSchema.index({ buyerId: 1 });
reviewSchema.index({ orderItemId: 1 }, { unique: true });

export const Review = mongoose.model<IReview>("Review", reviewSchema);
