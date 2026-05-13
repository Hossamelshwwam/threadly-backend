import mongoose from "mongoose";
import {
  Cart,
  Order,
  OrderItem,
  Inventory,
  Product,
  SellerProfile,
  SellerPayout,
  Review,
  User,
} from "../../models";
import { AppError } from "../../middleware/errorHandler";
import { clearCart } from "../cart/cart.service";
import { getPagination, buildPaginationMeta } from "../../utils/pagination";
import { env } from "../../config/env";
import {
  PlaceOrderInput,
  UpdateOrderItemStatusInput,
  AdminUpdateOrderInput,
  ListOrdersQuery,
} from "./order.schema";

// ── Shared: status transition map ─────────────────────────────────────────────
const STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
};

// ── Shared: sync parent order status ─────────────────────────────────────────
const syncOrderStatus = async (
  orderId: string,
  session: mongoose.ClientSession,
) => {
  const order = await Order.findById(orderId).session(session);
  if (!order) return;

  const items = await OrderItem.find({ orderId }).session(session);
  const statuses = items.map((i) => i.status);

  let newStatus: string = order.status;

  if (statuses.every((s) => s === "cancelled")) {
    newStatus = "cancelled";
  } else if (statuses.every((s) => s === "delivered")) {
    newStatus = "delivered";
  } else if (statuses.every((s) => s === "shipped" || s === "delivered")) {
    newStatus = "shipped";
  } else if (statuses.some((s) => s === "shipped" || s === "delivered")) {
    newStatus = "partially_shipped";
  } else if (statuses.some((s) => s === "processing")) {
    newStatus = "confirmed";
  }

  if (newStatus !== order.status) {
    order.status = newStatus as typeof order.status;
    await order.save({ session });
  }
};

// ── Shared: check and update payment status ────────────────────────────────
const checkAndUpdatePaymentStatus = async (
  orderId: string,
  session: mongoose.ClientSession,
) => {
  const order = await Order.findById(orderId).session(session);
  if (
    order &&
    order.paymentMethod === "cash_on_delivery" &&
    order.paymentStatus === "unpaid"
  ) {
    const allItems = await OrderItem.find({ orderId: order._id }).session(
      session,
    );
    // Include the current item's new status in the check
    const allDelivered = allItems.every((i) => i.status === "delivered");

    if (allDelivered) {
      order.paymentStatus = "paid";
      await order.save({ session });
    }
  }
};

// ── Shared: handle item delivery side effects ─────────────────────────────────
const handleDelivery = async (
  item: InstanceType<typeof OrderItem>,
  session: mongoose.ClientSession,
) => {
  // Deduct stock, release reserved
  await Inventory.findByIdAndUpdate(
    item.inventoryId,
    { $inc: { stock: -item.quantity, reserved: -item.quantity } },
    { session },
  );

  // Only create payout if item belongs to a seller (not admin product)
  if (item.sellerId) {
    await SellerProfile.findByIdAndUpdate(
      item.sellerId,
      { $inc: { totalSales: item.quantity } },
      { session },
    );

    const platformFeePercent = env.PLATFORM_FEE_PERCENT / 100;
    const platformFee = parseFloat(
      (item.total * platformFeePercent).toFixed(2),
    );
    const netAmount = parseFloat((item.total - platformFee).toFixed(2));

    await SellerPayout.create(
      [
        {
          sellerId: item.sellerId,
          orderId: item.orderId,
          amount: item.total,
          platformFee,
          netAmount,
          status: "pending",
        },
      ],
      { session, ordered: true },
    );
  }

  // If cash on delivery — mark order as paid when all items are delivered
  await checkAndUpdatePaymentStatus(item.orderId.toString(), session);
};

// ── Shared: apply item status transition ──────────────────────────────────────
const applyItemStatusTransition = async (
  item: InstanceType<typeof OrderItem>,
  input: UpdateOrderItemStatusInput,
  session: mongoose.ClientSession,
) => {
  const allowed = STATUS_TRANSITIONS[item.status] ?? [];
  if (!allowed.includes(input.status))
    throw new AppError(
      `Cannot transition from "${item.status}" to "${input.status}"`,
      400,
    );

  const previousStatus = item.status;
  item.status = input.status;
  if (input.trackingNumber) item.trackingNumber = input.trackingNumber;
  await item.save({ session });

  if (input.status === "cancelled") {
    await Inventory.findByIdAndUpdate(
      item.inventoryId,
      { $inc: { reserved: -item.quantity } },
      { session },
    );
  }

  if (input.status === "delivered" && previousStatus !== "delivered") {
    await handleDelivery(item, session);
  }

  await syncOrderStatus(item.orderId.toString(), session);
};

// ── Resolve shipping address ─────────────────────────────────────────────
const resolveShippingAddress = async (
  userId: string,
  shippingInput: PlaceOrderInput["shippingAddress"],
  session: mongoose.ClientSession,
) => {
  const user = await User.findById(userId)
    .select("name phone addresses")
    .session(session);

  if (!user) {
    throw new AppError("User not found", 404);
  }

  // ── Use saved address ─────────────────────
  if (shippingInput.addressId) {
    const existingAddress = user.addresses.find(
      (a) => a._id?.toString() === shippingInput.addressId,
    );

    if (!existingAddress) {
      throw new AppError("Address not found", 404);
    }

    return {
      fullName: user.name,
      street: existingAddress.street,
      city: existingAddress.city,
      state: existingAddress.state,
      postalCode: existingAddress.postalCode,
      country: existingAddress.country,
      phone: user.phone,
    };
  }

  // ── Use new address ───────────────────────
  if (shippingInput.newAddress) {
    const newAddress = shippingInput.newAddress;

    const finalShippingAddress = {
      fullName: newAddress.fullName,
      street: newAddress.street,
      city: newAddress.city,
      state: newAddress.state,
      postalCode: newAddress.postalCode,
      country: newAddress.country,
      phone: newAddress.phone,
    };

    // Save to addresses list
    if (newAddress.saveToAddresses) {
      if (newAddress.isDefault) {
        user.addresses.forEach((a) => {
          a.isDefault = false;
        });
      }

      user.addresses.push({
        label: newAddress.label || "Home",
        street: newAddress.street,
        city: newAddress.city,
        state: newAddress.state,
        postalCode: newAddress.postalCode,
        country: newAddress.country,
        isDefault: newAddress.isDefault || user.addresses.length === 0,
      } as never);

      await user.save({ session });
    }

    return finalShippingAddress;
  }

  throw new AppError("Shipping address is required", 400);
};

// ── Place order ───────────────────────────────────────────────────────────────
export const placeOrder = async (userId: string, input: PlaceOrderInput) => {
  // 1. Load cart with inventory details
  const cart = await Cart.findOne({ userId }).populate("items.inventoryId");
  if (!cart || cart.items.length === 0)
    throw new AppError("Your cart is empty", 400);

  // 2. Validate all items and lock stock inside a session (atomic)
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // 3. Resolve shipping address (supports saved + new addresses + automatic saving)
    const shippingAddress = await resolveShippingAddress(
      userId,
      input.shippingAddress,
      session,
    );

    const orderItemsData: {
      productId: mongoose.Types.ObjectId;
      sellerId: mongoose.Types.ObjectId;
      inventoryId: mongoose.Types.ObjectId;
      productName: string;
      productImage?: string;
      size: string;
      color: string;
      quantity: number;
      unitPrice: number;
      total: number;
    }[] = [];

    let subtotal = 0;

    // 4. Validate each cart item
    for (const item of cart.items) {
      const variant = await Inventory.findById(item.inventoryId._id).session(
        session,
      );
      if (!variant) throw new AppError(`Variant not found`, 404);

      const available = variant.stock - variant.reserved;
      if (available < item.quantity)
        throw new AppError(
          `Insufficient stock for variant ${variant.sku}. Only ${available} unit(s) left.`,
          400,
        );

      const product = await Product.findById(item.productId).session(session);
      if (!product || product.status !== "active")
        throw new AppError(
          `Product ${item.productId} is no longer available`,
          400,
        );

      // Reserve the stock
      variant.reserved += item.quantity;
      await variant.save({ session });

      const itemTotal = item.priceSnapshot * item.quantity;
      subtotal += itemTotal;

      orderItemsData.push({
        productId: product._id,
        sellerId: product?.sellerId ?? null,
        inventoryId: variant._id,
        productName: product.name,
        productImage: product.images[0],
        size: variant.size,
        color: variant.color,
        quantity: item.quantity,
        unitPrice: item.priceSnapshot,
        total: itemTotal,
      });
    }

    // 5. Create the Order
    const [order] = await Order.create(
      [
        {
          buyerId: userId,
          shippingAddress,
          subtotal,
          total: subtotal,
          paymentMethod: input.paymentMethod,
          paymentStatus:
            input.paymentMethod === "cash_on_delivery" ? "unpaid" : "paid",
          status: "pending",
        },
      ],
      { session, ordered: true },
    );

    // 6. Create all OrderItems
    const orderItems = await OrderItem.create(
      orderItemsData.map((item) => ({
        ...item,
        orderId: order._id,
        status: "pending",
      })),
      { session, ordered: true },
    );

    // 7. Commit transaction
    await session.commitTransaction();

    // 8. Clear cart outside transaction (non-critical)
    await clearCart(userId).catch(() => null);

    return { order, orderItems };
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

// ── Get order detail (buyer) ──────────────────────────────────────────────────
export const getOrderById = async (userId: string, orderId: string) => {
  const order = await Order.findById(orderId);
  if (!order) throw new AppError("Order not found", 404);
  if (order.buyerId.toString() !== userId) throw new AppError("Forbidden", 403);

  const items = await OrderItem.find({ orderId: order._id })
    .populate("productId", "name slug images")
    .populate("sellerId", "storeName storeSlug");

  return { order, items };
};

// ── List buyer orders ─────────────────────────────────────────────────────────
export const listMyOrders = async (userId: string, query: ListOrdersQuery) => {
  const { skip, limit, page } = getPagination(query.page, query.limit);

  const filter: Record<string, unknown> = { buyerId: userId };
  if (query.status) filter.status = query.status;
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  if (query.from || query.to) {
    filter.createdAt = {
      ...(query.from && { $gte: new Date(query.from) }),
      ...(query.to && { $lte: new Date(query.to) }),
    };
  }

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);

  // Attach items count per order
  const ordersWithCounts = await Promise.all(
    orders.map(async (order) => {
      const itemCount = await OrderItem.countDocuments({ orderId: order._id });
      return Object.assign(order, { itemCount });
    }),
  );

  return {
    orders: ordersWithCounts,
    pagination: buildPaginationMeta(total, page, limit),
  };
};

// ── Cancel order item (buyer) ─────────────────────────────────────────────────
export const cancelOrderItem = async (userId: string, itemId: string) => {
  const item = await OrderItem.findById(itemId);
  if (!item) throw new AppError("Order item not found", 404);

  // Verify ownership via order
  const order = await Order.findById(item.orderId);
  if (!order || order.buyerId.toString() !== userId)
    throw new AppError("Forbidden", 403);

  if (!["pending", "processing"].includes(item.status))
    throw new AppError(
      `Cannot cancel an item with status: ${item.status}`,
      400,
    );

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Release reserved stock
    await Inventory.findByIdAndUpdate(
      item.inventoryId,
      { $inc: { reserved: -item.quantity } },
      { session },
    );

    item.status = "cancelled";
    await item.save({ session });

    // Check if all items in this order are now cancelled
    const allItems = await OrderItem.find({ orderId: order._id }).session(
      session,
    );
    const allCancelled = allItems.every((i) => i.status === "cancelled");
    if (allCancelled) {
      order.status = "cancelled";
      await order.save({ session });
    }

    await session.commitTransaction();
    return item;
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

// ── Get pending reviews (buyer) ─────────────────────────────────────────
export const getPendingReviews = async (userId: string) => {
  // Get all delivered order items for this buyer
  const orders = await Order.find({ buyerId: userId });
  const orderIds = orders.map((o) => o._id);

  const deliveredItems = await OrderItem.find({
    orderId: { $in: orderIds },
    status: "delivered",
  }).populate("productId", "name slug images");

  // Get items already reviewed
  const reviewedItemIds = await Review.find({ buyerId: userId }).distinct(
    "orderItemId",
  );

  // Filter out already reviewed
  const pending = deliveredItems.filter(
    (item) =>
      !reviewedItemIds.map((id) => id.toString()).includes(item._id.toString()),
  );

  return pending;
};

// ── Seller: list own order items ──────────────────────────────────────────────
export const listSellerOrderItems = async (
  userId: string,
  query: ListOrdersQuery,
) => {
  const seller = await SellerProfile.findOne({ userId });
  if (!seller) throw new AppError("Seller profile not found", 404);

  const { skip, limit, page } = getPagination(query.page, query.limit);

  const filter: Record<string, unknown> = { sellerId: seller._id };
  if (query.status) filter.status = query.status;

  const [items, total] = await Promise.all([
    OrderItem.find(filter)
      .populate(
        "orderId",
        "orderNumber shippingAddress paymentMethod paymentStatus createdAt",
      )
      .populate("productId", "name slug images")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    OrderItem.countDocuments(filter),
  ]);

  return { items, pagination: buildPaginationMeta(total, page, limit) };
};

// ── Seller: update order item status ─────────────────────────────────────────
export const updateOrderItemStatus = async (
  userId: string,
  itemId: string,
  input: UpdateOrderItemStatusInput,
) => {
  const seller = await SellerProfile.findOne({ userId });
  if (!seller) throw new AppError("Seller profile not found", 404);

  const item = await OrderItem.findById(itemId);
  if (!item) throw new AppError("Order item not found", 404);
  if (item.sellerId?.toString() !== seller._id.toString())
    throw new AppError("Forbidden", 403);

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    await applyItemStatusTransition(item, input, session);
    await session.commitTransaction();
    return item;
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

// ── Admin: update order item status ──────────────────────────────────────────
export const adminUpdateOrderItemStatus = async (
  itemId: string,
  input: UpdateOrderItemStatusInput,
) => {
  const item = await OrderItem.findById(itemId);
  if (!item) throw new AppError("Order item not found", 404);

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    await applyItemStatusTransition(item, input, session);
    await session.commitTransaction();
    return item;
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

// ── Admin: list all orders ────────────────────────────────────────────────────
export const adminListOrders = async (query: ListOrdersQuery) => {
  const { skip, limit, page } = getPagination(query.page, query.limit);

  const filter: Record<string, unknown> = {};
  if (query.status) filter.status = query.status;
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  if (query.from || query.to) {
    filter.createdAt = {
      ...(query.from && { $gte: new Date(query.from) }),
      ...(query.to && { $lte: new Date(query.to) }),
    };
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate("buyerId", "name email phone")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  return { orders, pagination: buildPaginationMeta(total, page, limit) };
};

// ── Admin: get full order detail ──────────────────────────────────────────────
export const adminGetOrder = async (orderId: string) => {
  const order = await Order.findById(orderId).populate(
    "buyerId",
    "name email phone",
  );
  if (!order) throw new AppError("Order not found", 404);

  const items = await OrderItem.find({ orderId: order._id })
    .populate("productId", "name slug images")
    .populate("sellerId", "storeName storeSlug logo");

  return { order, items };
};

// ── Admin: update order ───────────────────────────────────────────────────────
export const adminUpdateOrder = async (
  orderId: string,
  input: AdminUpdateOrderInput,
) => {
  const order = await Order.findById(orderId);
  if (!order) throw new AppError("Order not found", 404);

  if (input.paymentStatus) order.paymentStatus = input.paymentStatus;
  if (input.status) order.status = input.status;

  await order.save();
  return order;
};
