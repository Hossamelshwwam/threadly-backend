import { Router } from "express";
import { validate } from "../../middleware/validate";
import { requireAuth, requireAdmin } from "../../middleware/auth";
import { upload } from "../../lib/upload";
import * as controller from "./seller.controller";
import {
  registerSellerSchema,
  updateSellerSchema,
  adminUpdateSellerStatusSchema,
} from "./seller.schema";

/**
 * @swagger
 * tags:
 *   name: Sellers
 *   description: Seller store management
 */

const router = Router();

// ── Public ────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /seller/stores/{slug}:
 *   get:
 *     tags: [Sellers]
 *     summary: Get public storefront by slug
 *     security: []
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Storefront data }
 *       404: { description: Store not found }
 */
router.get("/stores/:slug", controller.getStorefront);

// ── Authenticated seller ──────────────────────────────────────────────────────

/**
 * @swagger
 * /seller/register:
 *   post:
 *     tags: [Sellers]
 *     summary: Register a new store (buyer → seller)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [storeName, bankDetails]
 *             properties:
 *               storeName:   { type: string }
 *               description: { type: string }
 *               bankDetails:
 *                 type: object
 *                 properties:
 *                   accountName:   { type: string }
 *                   accountNumber: { type: string }
 *                   bankName:      { type: string }
 *     responses:
 *       200: { description: Registration successful }
 *       409: { description: Store already exists }
 */
router.post(
  "/register",
  requireAuth,
  validate(registerSellerSchema),
  controller.registerSeller,
);

/**
 * @swagger
 * /seller/profile:
 *   get:
 *     tags: [Sellers]
 *     summary: Get own seller profile
 *     responses:
 *       200: { description: Profile data }
 *   put:
 *     tags: [Sellers]
 *     summary: Update own seller profile
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               storeName: { type: string }
 *               description: { type: string }
 *               bankDetails:
 *                 type: object
 *                 properties:
 *                   accountName: { type: string }
 *                   accountNumber: { type: string }
 *                   bankName: { type: string }
 *     responses:
 *       200: { description: Profile updated }
 */
router.get("/profile", requireAuth, controller.getMyProfile);
router.put(
  "/profile",
  requireAuth,
  validate(updateSellerSchema),
  controller.updateMyProfile,
);

/**
 * @swagger
 * /seller/profile/logo:
 *   patch:
 *     tags: [Sellers]
 *     summary: Upload store logo
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image: { type: string, format: binary }
 *     responses:
 *       200: { description: Logo uploaded }
 */
router.patch(
  "/profile/logo",
  requireAuth,
  upload.single("image"),
  controller.uploadLogo,
);

/**
 * @swagger
 * /seller/profile/banner:
 *   patch:
 *     tags: [Sellers]
 *     summary: Upload store banner
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image: { type: string, format: binary }
 *     responses:
 *       200: { description: Banner uploaded }
 */
router.patch(
  "/profile/banner",
  requireAuth,
  upload.single("image"),
  controller.uploadBanner,
);

// ── Admin ─────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /seller/admin:
 *   get:
 *     tags: [Sellers]
 *     summary: List all sellers (admin)
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, approved, suspended] }
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *     responses:
 *       200: { description: List of sellers }
 */
router.get("/admin", ...requireAdmin, controller.adminListSellers);

/**
 * @swagger
 * /seller/admin/{id}:
 *   get:
 *     tags: [Sellers]
 *     summary: Get single seller detail (admin)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Seller details }
 */
router.get("/admin/:id", ...requireAdmin, controller.adminGetSeller);

/**
 * @swagger
 * /seller/admin/{id}/status:
 *   patch:
 *     tags: [Sellers]
 *     summary: Approve or suspend a seller (admin)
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
 *               status:    { type: string, enum: [approved, suspended] }
 *               adminNote: { type: string }
 *     responses:
 *       200: { description: Status updated }
 */
router.patch(
  "/admin/:id/status",
  ...requireAdmin,
  validate(adminUpdateSellerStatusSchema),
  controller.adminUpdateSellerStatus,
);

export default router;
