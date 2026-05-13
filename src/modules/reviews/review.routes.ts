import { Router } from "express";
import { validate } from "../../middleware/validate";
import { requireAuth, requireAdmin } from "../../middleware/auth";
import { upload } from "../../lib/upload";
import * as controller from "./review.controller";
import { createReviewSchema, listReviewsQuerySchema } from "./review.schema";

/**
 * @swagger
 * tags:
 *   name: Reviews
 *   description: Product reviews management
 *
 * components:
 *   schemas:
 *     Review:
 *       type: object
 *       properties:
 *         _id:         { type: string }
 *         productId:   { type: string }
 *         buyerId:
 *           type: object
 *           properties:
 *             _id:  { type: string }
 *             name: { type: string }
 *         orderItemId: { type: string }
 *         rating:      { type: number, minimum: 1, maximum: 5, example: 4 }
 *         comment:     { type: string }
 *         images:      { type: array, items: { type: string } }
 *         verified:    { type: boolean, example: true }
 *         createdAt:   { type: string, format: date-time }
 *     ReviewsResponse:
 *       type: object
 *       properties:
 *         reviews:
 *           type: array
 *           items: { $ref: '#/components/schemas/Review' }
 *         pagination:     { $ref: '#/components/schemas/Pagination' }
 *         ratingBreakdown:
 *           type: object
 *           properties:
 *             5: { type: integer }
 *             4: { type: integer }
 *             3: { type: integer }
 *             2: { type: integer }
 *             1: { type: integer }
 *         averageRating: { type: number, example: 4.3 }
 *         totalReviews:  { type: integer, example: 42 }
 */

const router = Router();

// ── Public ────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /reviews/products/{productId}:
 *   get:
 *     tags: [Reviews]
 *     summary: List reviews for a product
 *     security: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: string }
 *         description: Product ObjectId
 *       - in: query
 *         name: rating
 *         schema: { type: integer, minimum: 1, maximum: 5 }
 *         description: Filter by exact star rating
 *       - in: query
 *         name: sort
 *         schema: { type: string, enum: [newest, oldest, rating_asc, rating_desc], default: newest }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: Reviews with rating breakdown
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:    { $ref: '#/components/schemas/ReviewsResponse' }
 *       404: { description: Product not found }
 */
router.get(
  "/products/:productId",
  validate(listReviewsQuerySchema, "query"),
  controller.listProductReviews,
);

// ── Seller ────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /reviews/seller:
 *   get:
 *     tags: [Reviews]
 *     summary: List all reviews on seller's products
 *     parameters:
 *       - in: query
 *         name: rating
 *         schema: { type: integer, minimum: 1, maximum: 5 }
 *       - in: query
 *         name: sort
 *         schema: { type: string, enum: [newest, oldest, rating_asc, rating_desc] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: Paginated reviews across all seller products
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:    { type: boolean, example: true }
 *                 data:       { type: array, items: { $ref: '#/components/schemas/Review' } }
 *                 pagination: { $ref: '#/components/schemas/Pagination' }
 *       401: { description: Unauthorized }
 *       404: { description: Seller profile not found }
 */
router.get(
  "/seller",
  requireAuth,
  validate(listReviewsQuerySchema, "query"),
  controller.listSellerReviews,
);

/**
 * @swagger
 * /reviews/{id}:
 *   get:
 *     tags: [Reviews]
 *     summary: Get a single review by ID
 *     security: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Review detail
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:    { $ref: '#/components/schemas/Review' }
 *       404: { description: Review not found }
 */
router.get("/:id", controller.getReview);

// ── Buyer ─────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /reviews:
 *   post:
 *     tags: [Reviews]
 *     summary: Submit a review for a delivered order item
 *     description: |
 *       Only buyers who have a **delivered** order item for the product can submit a review.
 *       One review per order item is enforced. Images are optional (max 5, 5MB each).
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [orderItemId, rating, comment]
 *             properties:
 *               orderItemId:
 *                 type: string
 *                 example: "64a1f2b3c4d5e6f7a8b9c0d1"
 *                 description: The delivered OrderItem ObjectId
 *               rating:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 5
 *                 example: 4
 *               comment:
 *                 type: string
 *                 minLength: 5
 *                 maxLength: 2000
 *                 example: "Great quality, fits perfectly!"
 *               images:
 *                 type: array
 *                 items: { type: string, format: binary }
 *                 description: Optional review photos (max 5)
 *     responses:
 *       201:
 *         description: Review submitted and product rating updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string, example: "Review submitted" }
 *                 data:    { $ref: '#/components/schemas/Review' }
 *       400:
 *         description: Item not delivered yet
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       403:
 *         description: Forbidden — not your order item
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       404:
 *         description: Order item not found
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       409:
 *         description: Already reviewed this item
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.post(
  "",
  requireAuth,
  upload.array("images", 5),
  validate(createReviewSchema),
  controller.createReview,
);

/**
 * @swagger
 * /reviews/{id}:
 *   delete:
 *     tags: [Reviews]
 *     summary: Delete own review
 *     description: Buyer can delete their own review. Product rating is recalculated after deletion.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Review deleted and product rating recalculated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string, example: "Review deleted" }
 *       403: { description: Forbidden — not your review }
 *       404: { description: Review not found }
 */
router.delete("/:id", requireAuth, controller.deleteReview);

// ── Admin ─────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /reviews/admin/{id}:
 *   delete:
 *     tags: [Reviews]
 *     summary: Delete any review (admin moderation)
 *     description: Admin can remove any review that violates platform rules. Product rating is recalculated.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Review deleted by admin
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string, example: "Review deleted by admin" }
 *       404: { description: Review not found }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden — admin only }
 */
router.delete("/admin/:id", ...requireAdmin, controller.adminDeleteReview);

export default router;
