import { Cart, Product, Inventory } from "../../models";
import { AppError } from "../../middleware/errorHandler";
import { AddToCartInput, UpdateCartItemInput } from "./cart.schema";

// ── helpers ───────────────────────────────────────────────────────────────────
const getOrCreateCart = async (userId: string) => {
  let cart = await Cart.findOne({ userId });
  if (!cart) cart = await Cart.create({ userId, items: [] });
  return cart;
};

const validateVariant = async (
  productId: string,
  inventoryId: string,
  requestedQty: number,
) => {
  const product = await Product.findById(productId);
  if (!product || product.status !== "active")
    throw new AppError("Product not found or unavailable", 404);

  const variant = await Inventory.findById(inventoryId);
  if (!variant) throw new AppError("Variant not found", 404);
  if (variant.productId.toString() !== productId)
    throw new AppError("Variant does not belong to this product", 400);

  const available = variant.stock - variant.reserved;
  if (available < requestedQty)
    throw new AppError(`Only ${available} unit(s) available in stock`, 400);

  return { product, variant };
};

// ── Get cart ──────────────────────────────────────────────────────────────────
export const getCart = async (userId: string) => {
  const cart = await Cart.findOne({ userId })
    .populate({
      path: "items.productId",
      select: "name slug images basePrice status sellerId",
      populate: { path: "sellerId", select: "storeName storeSlug" },
    })
    .populate("items.inventoryId", "size color price stock reserved sku");

  if (!cart) return { items: [], total: 0, itemCount: 0 };

  // Filter out items whose product became unavailable and compute total
  const validItems = cart.items.filter((item) => {
    const product = item.productId as unknown as { status: string } | null;
    return product && product.status === "active";
  });

  const total = validItems.reduce(
    (sum, item) => sum + item.priceSnapshot * item.quantity,
    0,
  );
  const itemCount = validItems.reduce((sum, item) => sum + item.quantity, 0);

  return { items: validItems, total, itemCount };
};

// ── Add item ──────────────────────────────────────────────────────────────────
export const addToCart = async (userId: string, input: AddToCartInput) => {
  const { variant } = await validateVariant(
    input.productId,
    input.inventoryId,
    input.quantity,
  );

  const cart = await getOrCreateCart(userId);

  // If same variant already in cart, increment quantity
  const existingIndex = cart.items.findIndex(
    (item) => item.inventoryId.toString() === input.inventoryId,
  );

  if (existingIndex !== -1) {
    const newQty = cart.items[existingIndex].quantity + input.quantity;
    const available = variant.stock - variant.reserved;
    if (newQty > available)
      throw new AppError(
        `Cannot add more. Only ${available} unit(s) available.`,
        400,
      );
    cart.items[existingIndex].quantity = newQty;
  } else {
    cart.items.push({
      productId: input.productId as never,
      inventoryId: input.inventoryId as never,
      quantity: input.quantity,
      priceSnapshot: variant.price,
    });
  }

  await cart.save();
  return getCart(userId);
};

// ── Update item quantity ──────────────────────────────────────────────────────
export const updateCartItem = async (
  userId: string,
  inventoryId: string,
  input: UpdateCartItemInput,
) => {
  const cart = await Cart.findOne({ userId });
  if (!cart) throw new AppError("Cart not found", 404);

  const itemIndex = cart.items.findIndex(
    (item) => item.inventoryId.toString() === inventoryId,
  );
  if (itemIndex === -1) throw new AppError("Item not found in cart", 404);

  const variant = await Inventory.findById(inventoryId);
  if (!variant) throw new AppError("Variant not found", 404);

  const available = variant.stock - variant.reserved;
  if (input.quantity > available)
    throw new AppError(`Only ${available} unit(s) available in stock`, 400);

  cart.items[itemIndex].quantity = input.quantity;
  await cart.save();
  return getCart(userId);
};

// ── Remove item ───────────────────────────────────────────────────────────────
export const removeCartItem = async (userId: string, inventoryId: string) => {
  const cart = await Cart.findOne({ userId });
  if (!cart) throw new AppError("Cart not found", 404);

  const exists = cart.items.some(
    (item) => item.inventoryId.toString() === inventoryId,
  );
  if (!exists) throw new AppError("Item not found in cart", 404);

  cart.items = cart.items.filter(
    (item) => item.inventoryId.toString() !== inventoryId,
  );
  await cart.save();
  return getCart(userId);
};

// ── Clear cart ────────────────────────────────────────────────────────────────
export const clearCart = async (userId: string) => {
  await Cart.findOneAndUpdate({ userId }, { items: [] });
};
