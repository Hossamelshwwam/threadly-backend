import { SellerPayout, SellerProfile } from "../../models";
import { AppError } from "../../middleware/errorHandler";
import { getPagination, buildPaginationMeta } from "../../utils/pagination";
import { UpdatePayoutStatusInput, ListPayoutsQuery } from "./payout.schema";

// ── Seller: list own payouts ──────────────────────────────────────────────────
export const listMyPayouts = async (
  userId: string,
  query: ListPayoutsQuery,
) => {
  const seller = await SellerProfile.findOne({ userId });
  if (!seller) throw new AppError("Seller profile not found", 404);

  const { skip, limit, page } = getPagination(query.page, query.limit);

  const filter: Record<string, unknown> = { sellerId: seller._id };
  if (query.status) filter.status = query.status;
  if (query.from || query.to) {
    filter.createdAt = {
      ...(query.from && { $gte: new Date(query.from) }),
      ...(query.to && { $lte: new Date(query.to) }),
    };
  }

  const [payouts, total] = await Promise.all([
    SellerPayout.find(filter)
      .populate("orderId", "orderNumber total createdAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    SellerPayout.countDocuments(filter),
  ]);

  // Summary stats
  const [summary] = await SellerPayout.aggregate([
    { $match: { sellerId: seller._id } },
    {
      $group: {
        _id: null,
        totalEarned: { $sum: "$amount" },
        totalFees: { $sum: "$platformFee" },
        totalNet: { $sum: "$netAmount" },
        totalPaid: {
          $sum: { $cond: [{ $eq: ["$status", "paid"] }, "$netAmount", 0] },
        },
        totalPending: {
          $sum: { $cond: [{ $eq: ["$status", "pending"] }, "$netAmount", 0] },
        },
        totalProcessing: {
          $sum: {
            $cond: [{ $eq: ["$status", "processing"] }, "$netAmount", 0],
          },
        },
      },
    },
  ]);

  return {
    payouts,
    pagination: buildPaginationMeta(total, page, limit),
    summary: summary ?? {
      totalEarned: 0,
      totalFees: 0,
      totalNet: 0,
      totalPaid: 0,
      totalPending: 0,
      totalProcessing: 0,
    },
  };
};

// ── Seller: get single payout ─────────────────────────────────────────────────
export const getMyPayout = async (userId: string, payoutId: string) => {
  const seller = await SellerProfile.findOne({ userId });
  if (!seller) throw new AppError("Seller profile not found", 404);

  const payout = await SellerPayout.findById(payoutId)
    .populate("orderId", "orderNumber total shippingAddress createdAt")
    .populate("processedBy", "name email");

  if (!payout) throw new AppError("Payout not found", 404);
  if (payout.sellerId.toString() !== seller._id.toString())
    throw new AppError("Forbidden", 403);

  return payout;
};

// ── Admin: list all payouts ───────────────────────────────────────────────────
export const adminListPayouts = async (query: ListPayoutsQuery) => {
  const { skip, limit, page } = getPagination(query.page, query.limit);

  const filter: Record<string, unknown> = {};
  if (query.status) filter.status = query.status;
  if (query.seller) filter.sellerId = query.seller;
  if (query.from || query.to) {
    filter.createdAt = {
      ...(query.from && { $gte: new Date(query.from) }),
      ...(query.to && { $lte: new Date(query.to) }),
    };
  }

  const [payouts, total] = await Promise.all([
    SellerPayout.find(filter)
      .populate("sellerId", "storeName storeSlug bankDetails")
      .populate("orderId", "orderNumber total createdAt")
      .populate("processedBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    SellerPayout.countDocuments(filter),
  ]);

  // Platform-wide summary
  const [summary] = await SellerPayout.aggregate([
    ...(Object.keys(filter).length ? [{ $match: filter }] : []),
    {
      $group: {
        _id: null,
        totalAmount: { $sum: "$amount" },
        totalFees: { $sum: "$platformFee" },
        totalNet: { $sum: "$netAmount" },
        totalPaid: {
          $sum: { $cond: [{ $eq: ["$status", "paid"] }, "$netAmount", 0] },
        },
        totalPending: {
          $sum: { $cond: [{ $eq: ["$status", "pending"] }, "$netAmount", 0] },
        },
        totalProcessing: {
          $sum: {
            $cond: [{ $eq: ["$status", "processing"] }, "$netAmount", 0],
          },
        },
        totalRejected: {
          $sum: { $cond: [{ $eq: ["$status", "rejected"] }, "$netAmount", 0] },
        },
      },
    },
  ]);

  return {
    payouts,
    pagination: buildPaginationMeta(total, page, limit),
    summary: summary ?? {
      totalAmount: 0,
      totalFees: 0,
      totalNet: 0,
      totalPaid: 0,
      totalPending: 0,
      totalProcessing: 0,
      totalRejected: 0,
    },
  };
};

// ── Admin: get single payout ──────────────────────────────────────────────────
export const adminGetPayout = async (payoutId: string) => {
  const payout = await SellerPayout.findById(payoutId)
    .populate("sellerId", "storeName storeSlug bankDetails rating totalSales")
    .populate(
      "orderId",
      "orderNumber total shippingAddress paymentMethod createdAt",
    )
    .populate("processedBy", "name email");

  if (!payout) throw new AppError("Payout not found", 404);
  return payout;
};

// ── Admin: update payout status ───────────────────────────────────────────────
export const adminUpdatePayoutStatus = async (
  adminId: string,
  payoutId: string,
  input: UpdatePayoutStatusInput,
) => {
  const payout = await SellerPayout.findById(payoutId);
  if (!payout) throw new AppError("Payout not found", 404);

  // Validate transition
  const transitions: Record<string, string[]> = {
    pending: ["processing", "rejected"],
    processing: ["paid", "rejected"],
  };

  const allowed = transitions[payout.status] ?? [];
  if (!allowed.includes(input.status))
    throw new AppError(
      `Cannot transition from "${payout.status}" to "${input.status}"`,
      400,
    );

  payout.status = input.status;
  payout.processedBy = adminId as never;
  if (input.adminNote) payout.adminNote = input.adminNote;

  await payout.save();
  return payout;
};

// ── Admin: summary stats ──────────────────────────────────────────────────────
export const adminPayoutStats = async () => {
  const stats = await SellerPayout.aggregate([
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        netAmount: { $sum: "$netAmount" },
      },
    },
  ]);

  // Shape into a readable object
  const result: Record<string, { count: number; netAmount: number }> = {
    pending: { count: 0, netAmount: 0 },
    processing: { count: 0, netAmount: 0 },
    paid: { count: 0, netAmount: 0 },
    rejected: { count: 0, netAmount: 0 },
  };

  for (const s of stats) {
    result[s._id] = { count: s.count, netAmount: s.netAmount };
  }

  return result;
};
