import mongoose, { Document, Schema, Types } from "mongoose";

export interface IInventory extends Document {
  productId: Types.ObjectId;
  sku: string;
  size: string;
  color: string;
  stock: number;
  reserved: number;
  price: number;
  createdAt: Date;
  updatedAt: Date;

  // virtual
  available: number;
}

const inventorySchema = new Schema<IInventory>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    sku: {
      type: String,
      required: [true, "SKU is required"],
      unique: true,
      uppercase: true,
      trim: true,
    },
    size: {
      type: String,
      required: [true, "Size is required"],
      trim: true,
    },
    color: {
      type: String,
      required: [true, "Color is required"],
      trim: true,
    },
    stock: {
      type: Number,
      required: true,
      min: [0, "Stock cannot be negative"],
      default: 0,
    },
    reserved: {
      type: Number,
      default: 0,
      min: 0,
    },
    price: {
      type: Number,
      required: [true, "Variant price is required"],
      min: [0, "Price cannot be negative"],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// Available = stock - reserved
inventorySchema.virtual("available").get(function (this: IInventory) {
  return Math.max(0, this.stock - this.reserved);
});

inventorySchema.index({ productId: 1 });
inventorySchema.index({ sku: 1 });
inventorySchema.index({ productId: 1, size: 1, color: 1 }, { unique: true });

export const Inventory = mongoose.model<IInventory>(
  "Inventory",
  inventorySchema,
);
