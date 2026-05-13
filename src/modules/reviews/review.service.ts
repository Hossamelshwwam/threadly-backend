import { Review, OrderItem, Product } from "../../models";
import { AppError } from "../../middleware/errorHandler";
import { uploadToCloudinary } from "../../lib/upload";
import { getPagination, buildPaginationMeta } from "../../utils/pagination";
import { CreateReviewInput, ListReviewsQuery } from "./review.schema";
import { SortOrder, Types } from "mongoose";

// ── Create review ─────────────────────────────────────────────────────────────
export const createReview = async (
  userId: string,
  input: CreateReviewInput,
  imageBuffers: Buffer[],
) => {
  // 1. Verify order item exists and belongs to this buyer
  const orderItem = await OrderItem.findById(input.orderItemId).populate(
    "orderId",
  );
  if (!orderItem) throw new AppError("Order item not found", 404);

  const order = orderItem.orderId as unknown as {
    buyerId: { toString: () => string };
  };
  if (order.buyerId.toString() !== userId) throw new AppError("Forbidden", 403);

  // 2. Only delivered items can be reviewed
  if (orderItem.status !== "delivered")
    throw new AppError(
      "You can only review items that have been delivered",
      400,
    );

  // 3. One review per order item
  const existing = await Review.findOne({ orderItemId: input.orderItemId });
  if (existing) throw new AppError("You have already reviewed this item", 409);

  // 4. Upload images if provided
  let images: string[] = [];
  if (imageBuffers.length > 0) {
    images = await Promise.all(
      imageBuffers.map((b) => uploadToCloudinary(b, "reviews")),
    );
  }

  // 5. Create review
  const review = await Review.create({
    productId: orderItem.productId,
    buyerId: userId,
    orderItemId: input.orderItemId,
    rating: input.rating,
    comment: input.comment,
    images,
    verified: true,
  });

  // 6. Recalculate product rating
  await recalculateProductRating(orderItem.productId.toString());

  return review;
};

// ── Recalculate product rating ────────────────────────────────────────────────
const recalculateProductRating = async (productId: string) => {
  const stats = await Review.aggregate([
    { $match: { productId: new Types.ObjectId(productId) } },
    {
      $group: {
        _id: null,
        avgRating: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);

  const avg = stats[0]?.avgRating ?? 0;
  const count = stats[0]?.count ?? 0;

  await Product.findByIdAndUpdate(productId, {
    rating: Math.round(avg * 10) / 10,
    reviewCount: count,
  });
};

// ── List reviews for a product ────────────────────────────────────────────────
export const listProductReviews = async (
  productId: string,
  query: ListReviewsQuery,
) => {
  const product = await Product.findById(productId);
  if (!product) throw new AppError("Product not found", 404);

  const { skip, limit, page } = getPagination(query.page, query.limit);

  const filter: Record<string, unknown> = { productId };
  if (query.rating) filter.rating = query.rating;

  const sortMap: Record<string, { [key: string]: SortOrder }> = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    rating_asc: { rating: 1 },
    rating_desc: { rating: -1 },
  };
  const sort = sortMap[query.sort];

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .populate("buyerId", "name")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Review.countDocuments(filter),
  ]);

  // Rating breakdown
  const breakdown = await Review.aggregate([
    {
      $match: {
        productId: new (require("mongoose").Types.ObjectId)(productId),
      },
    },
    { $group: { _id: "$rating", count: { $sum: 1 } } },
    { $sort: { _id: -1 } },
  ]);

  const ratingBreakdown: Record<number, number> = {
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0,
  };
  for (const b of breakdown) ratingBreakdown[b._id] = b.count;

  return {
    reviews,
    pagination: buildPaginationMeta(total, page, limit),
    ratingBreakdown,
    averageRating: product.rating,
    totalReviews: product.reviewCount,
  };
};

// ── Get single review ─────────────────────────────────────────────────────────
export const getReview = async (reviewId: string) => {
  const review = await Review.findById(reviewId)
    .populate("buyerId", "name")
    .populate("productId", "name slug images");
  if (!review) throw new AppError("Review not found", 404);
  return review;
};

// ── Delete own review ─────────────────────────────────────────────────────────
export const deleteReview = async (userId: string, reviewId: string) => {
  const review = await Review.findById(reviewId);
  if (!review) throw new AppError("Review not found", 404);
  if (review.buyerId.toString() !== userId)
    throw new AppError("Forbidden", 403);

  const productId = review.productId.toString();
  await review.deleteOne();
  await recalculateProductRating(productId);
};

// ── Seller: list reviews on own products ──────────────────────────────────────
export const listSellerReviews = async (
  userId: string,
  query: ListReviewsQuery,
) => {
  const { SellerProfile } = await import("../../models");
  const seller = await SellerProfile.findOne({ userId });
  if (!seller) throw new AppError("Seller profile not found", 404);

  const { skip, limit, page } = getPagination(query.page, query.limit);

  // Get all product IDs belonging to this seller
  const sellerProducts = await Product.find({ sellerId: seller._id }).distinct(
    "_id",
  );

  const filter: Record<string, unknown> = {
    productId: { $in: sellerProducts },
  };
  if (query.rating) filter.rating = query.rating;

  const sortMap: Record<string, { [key: string]: SortOrder }> = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    rating_asc: { rating: 1 },
    rating_desc: { rating: -1 },
  };

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .populate("buyerId", "name")
      .populate("productId", "name slug images")
      .sort(sortMap[query.sort])
      .skip(skip)
      .limit(limit),
    Review.countDocuments(filter),
  ]);

  return { reviews, pagination: buildPaginationMeta(total, page, limit) };
};

// ── Admin: delete any review ──────────────────────────────────────────────────
export const adminDeleteReview = async (reviewId: string) => {
  const review = await Review.findById(reviewId);
  if (!review) throw new AppError("Review not found", 404);

  const productId = review.productId.toString();
  await review.deleteOne();
  await recalculateProductRating(productId);
};
