import { Inventory, Product, SellerProfile } from "../../models";
import { AppError } from "../../middleware/errorHandler";
import {
  CreateVariantInput,
  UpdateVariantInput,
  BulkCreateVariantsInput,
} from "./inventory.schema";

// ── helpers ───────────────────────────────────────────────────────────────────
const assertSellerOwnsProduct = async (
  userId: string,
  role: string,
  productId: string,
) => {
  const product = await Product.findById(productId);
  if (!product) throw new AppError("Product not found", 404);

  if (role === "admin") return { seller: null, product };

  const seller = await SellerProfile.findOne({ userId });
  if (!seller) throw new AppError("Seller profile not found", 404);
  if (seller.status !== "approved")
    throw new AppError("Store not approved", 403);
  if (product.sellerId.toString() !== seller._id.toString())
    throw new AppError("Forbidden", 403);

  return { seller, product };
};

// ── Create single variant ─────────────────────────────────────────────────────
export const createVariant = async (
  userId: string,
  role: string,
  productId: string,
  input: CreateVariantInput,
) => {
  await assertSellerOwnsProduct(userId, role, productId);

  const existing = await Inventory.findOne({
    productId,
    size: input.size,
    color: input.color,
  });
  if (existing)
    throw new AppError(
      "A variant with this size and color already exists",
      409,
    );

  const skuTaken = await Inventory.findOne({ sku: input.sku.toUpperCase() });
  if (skuTaken) throw new AppError("SKU already in use", 409);

  const variant = await Inventory.create({ productId, ...input });
  return variant;
};

// ── Bulk create variants ──────────────────────────────────────────────────────
export const bulkCreateVariants = async (
  userId: string,
  role: string,
  productId: string,
  input: BulkCreateVariantsInput,
) => {
  await assertSellerOwnsProduct(userId, role, productId);

  // Check for duplicate SKUs within the request
  const skus = input.variants.map((v) => v.sku.toUpperCase());
  if (new Set(skus).size !== skus.length)
    throw new AppError("Duplicate SKUs in request", 400);

  // Check for existing SKUs in DB
  const existingSkus = await Inventory.find({ sku: { $in: skus } }).distinct(
    "sku",
  );
  if (existingSkus.length > 0)
    throw new AppError(`SKUs already in use: ${existingSkus.join(", ")}`, 409);

  // Check for duplicate size+color combos within request
  const combos = input.variants.map((v) => `${v.size}|${v.color}`);
  if (new Set(combos).size !== combos.length)
    throw new AppError("Duplicate size+color combinations in request", 400);

  const variants = await Inventory.insertMany(
    input.variants.map((v) => ({ productId, ...v })),
  );
  return variants;
};

// ── List variants for a product ───────────────────────────────────────────────
export const listVariants = async (productId: string) => {
  const product = await Product.findById(productId);
  if (!product) throw new AppError("Product not found", 404);

  const variants = await Inventory.find({ productId }).sort({
    size: 1,
    color: 1,
  });
  return variants;
};

// ── Update variant ────────────────────────────────────────────────────────────
export const updateVariant = async (
  userId: string,
  role: string,
  variantId: string,
  input: UpdateVariantInput,
) => {
  const variant = await Inventory.findById(variantId);
  if (!variant) throw new AppError("Variant not found", 404);

  await assertSellerOwnsProduct(userId, role, variant.productId.toString());

  // Check no collision if size or color changed
  if (input.size || input.color) {
    const newSize = input.size ?? variant.size;
    const newColor = input.color ?? variant.color;
    const collision = await Inventory.findOne({
      productId: variant.productId,
      size: newSize,
      color: newColor,
      _id: { $ne: variant._id },
    });
    if (collision)
      throw new AppError(
        "A variant with this size and color already exists",
        409,
      );
    if (input.size) variant.size = input.size;
    if (input.color) variant.color = input.color;
  }

  if (input.stock !== undefined) variant.stock = input.stock;
  if (input.price !== undefined) variant.price = input.price;

  await variant.save();
  return variant;
};

// ── Delete variant ────────────────────────────────────────────────────────────
export const deleteVariant = async (
  userId: string,
  role: string,
  variantId: string,
) => {
  const variant = await Inventory.findById(variantId);
  if (!variant) throw new AppError("Variant not found", 404);

  await assertSellerOwnsProduct(userId, role, variant.productId.toString());

  if (variant.reserved > 0)
    throw new AppError(
      "Cannot delete a variant with reserved stock (pending orders)",
      400,
    );

  await variant.deleteOne();
};

// ── Restock ───────────────────────────────────────────────────────────────────
export const restockVariant = async (
  userId: string,
  role: string,
  variantId: string,
  quantity: number,
) => {
  if (quantity <= 0) throw new AppError("Quantity must be positive", 400);

  const variant = await Inventory.findById(variantId);
  if (!variant) throw new AppError("Variant not found", 404);

  await assertSellerOwnsProduct(userId, role, variant.productId.toString());

  variant.stock += quantity;
  await variant.save();
  return variant;
};
