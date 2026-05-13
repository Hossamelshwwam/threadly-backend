import { Router } from "express";
import { validate } from "../../middleware/validate";
import {
  requireAuth,
  requireAdmin,
  requireSeller,
} from "../../middleware/auth";
import * as controller from "./payout.controller";
import {
  updatePayoutStatusSchema,
  listPayoutsQuerySchema,
} from "./payout.schema";

/**
 * @swagger
 * tags:
 *   name: Payouts
 *   description: Seller payout management
 *
 * components:
 *   schemas:
 *     Payout:
 *       type: object
 *       properties:
 *         _id:         { type: string }
 *         sellerId:    { type: string }
 *         orderId:     { type: string }
 *         amount:      { type: number, example: 500 }
 *         platformFee: { type: number, example: 50 }
 *         netAmount:   { type: number, example: 450 }
 *         status:      { type: string, enum: [pending, processing, paid, rejected] }
 *         adminNote:   { type: string, nullable: true }
 *         processedBy: { type: string, nullable: true }
 *         createdAt:   { type: string, format: date-time }
 *     PayoutSummary:
 *       type: object
 *       properties:
 *         totalEarned:     { type: number }
 *         totalFees:       { type: number }
 *         totalNet:        { type: number }
 *         totalPaid:       { type: number }
 *         totalPending:    { type: number }
 *         totalProcessing: { type: number }
 */

const router = Router();

// ── Seller ────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /payouts/seller:
 *   get:
 *     tags: [Payouts]
 *     summary: List seller's own payouts with earnings summary
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, processing, paid, rejected] }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date, example: "2026-01-01" }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date, example: "2026-12-31" }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: Paginated payouts with summary stats
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   type: object
 *                   properties:
 *                     payouts:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/Payout' }
 *                     pagination: { $ref: '#/components/schemas/Pagination' }
 *                     summary:    { $ref: '#/components/schemas/PayoutSummary' }
 *       401: { description: Unauthorized }
 *       404: { description: Seller profile not found }
 */
router.get(
  "/seller",
  ...requireSeller,
  validate(listPayoutsQuerySchema, "query"),
  controller.listMyPayouts,
);

/**
 * @swagger
 * /payouts/seller/{id}:
 *   get:
 *     tags: [Payouts]
 *     summary: Get a single payout detail (seller)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Payout detail with order info
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:    { $ref: '#/components/schemas/Payout' }
 *       403: { description: Forbidden — not your payout }
 *       404: { description: Payout not found }
 */
router.get("/seller/:id", ...requireSeller, controller.getMyPayout);

// ── Admin ─────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /payouts/admin/stats:
 *   get:
 *     tags: [Payouts]
 *     summary: Get platform-wide payout stats grouped by status (admin)
 *     responses:
 *       200:
 *         description: Stats per status
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   type: object
 *                   properties:
 *                     pending:
 *                       type: object
 *                       properties:
 *                         count:     { type: integer }
 *                         netAmount: { type: number }
 *                     processing:
 *                       type: object
 *                       properties:
 *                         count:     { type: integer }
 *                         netAmount: { type: number }
 *                     paid:
 *                       type: object
 *                       properties:
 *                         count:     { type: integer }
 *                         netAmount: { type: number }
 *                     rejected:
 *                       type: object
 *                       properties:
 *                         count:     { type: integer }
 *                         netAmount: { type: number }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden — admin only }
 */
router.get("/admin/stats", ...requireAdmin, controller.adminPayoutStats);

/**
 * @swagger
 * /payouts/admin:
 *   get:
 *     tags: [Payouts]
 *     summary: List all payouts across all sellers (admin)
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, processing, paid, rejected] }
 *       - in: query
 *         name: seller
 *         schema: { type: string, description: "SellerProfile ObjectId" }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: Paginated payouts with platform summary
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   type: object
 *                   properties:
 *                     payouts:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/Payout' }
 *                     pagination: { $ref: '#/components/schemas/Pagination' }
 *                     summary:
 *                       type: object
 *                       properties:
 *                         totalAmount:     { type: number }
 *                         totalFees:       { type: number }
 *                         totalNet:        { type: number }
 *                         totalPaid:       { type: number }
 *                         totalPending:    { type: number }
 *                         totalProcessing: { type: number }
 *                         totalRejected:   { type: number }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden — admin only }
 */
router.get(
  "/admin",
  ...requireAdmin,
  validate(listPayoutsQuerySchema, "query"),
  controller.adminListPayouts,
);

/**
 * @swagger
 * /payouts/admin/{id}:
 *   get:
 *     tags: [Payouts]
 *     summary: Get full payout detail including seller bank info (admin)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Full payout detail
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:    { $ref: '#/components/schemas/Payout' }
 *       404: { description: Payout not found }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden — admin only }
 */
router.get("/admin/:id", ...requireAdmin, controller.adminGetPayout);

/**
 * @swagger
 * /payouts/admin/{id}/status:
 *   patch:
 *     tags: [Payouts]
 *     summary: Update payout status (admin)
 *     description: |
 *       Valid transitions:
 *       - pending → processing | rejected
 *       - processing → paid | rejected
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [processing, paid, rejected]
 *                 example: processing
 *               adminNote:
 *                 type: string
 *                 maxLength: 500
 *                 example: "Transferred via Instapay — ref #INS20260405"
 *     responses:
 *       200:
 *         description: Payout status updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:    { $ref: '#/components/schemas/Payout' }
 *       400: { description: Invalid status transition }
 *       404: { description: Payout not found }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden — admin only }
 */
router.patch(
  "/admin/:id/status",
  ...requireAdmin,
  validate(updatePayoutStatusSchema),
  controller.adminUpdatePayoutStatus,
);

export default router;
