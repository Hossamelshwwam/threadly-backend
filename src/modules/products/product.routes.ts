import { Router } from "express";
import { validate } from "../../middleware/validate";
import { requireAuth, requireAdmin } from "../../middleware/auth";
import { upload } from "../../lib/upload";
import * as controller from "./product.controller";
import {
  createProductSchema,
  updateProductSchema,
  listProductsQuerySchema,
} from "./product.schema";

/**
 * @swagger
 * tags:
 *   name: Products
 *   description: Product management
 */

const router = Router();

// ── Public ────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /products:
 *   get:
 *     tags: [Products]
 *     summary: List active products with filters
 *     security: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: seller
 *         schema: { type: string }
 *       - in: query
 *         name: minPrice
 *         schema: { type: number }
 *       - in: query
 *         name: maxPrice
 *         schema: { type: number }
 *       - in: query
 *         name: size
 *         schema: { type: string }
 *       - in: query
 *         name: color
 *         schema: { type: string }
 *       - in: query
 *         name: rating
 *         schema: { type: number }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: sort
 *         schema: { type: string, enum: [newest, price_asc, price_desc, rating] }
 *     responses:
 *       200: { description: Success }
 *   post:
 *     tags: [Products]
 *     summary: Create a new product
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, description, categoryId, basePrice]
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *               categoryId: { type: string }
 *               basePrice: { type: number }
 *               status: { type: string, enum: [draft, active], default: draft }
 *               attributes:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [key, value]
 *                   properties:
 *                     key: { type: string }
 *                     value: { type: string }
 *     responses:
 *       200: { description: Success }
 */
router.get(
  "",
  validate(listProductsQuerySchema, "query"),
  controller.listProducts,
);

/**
 * @swagger
 * /products/{slug}:
 *   get:
 *     tags: [Products]
 *     summary: Get product detail by slug
 *     security: []
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Success }
 */
router.get("/:slug", controller.getProductBySlug);

// ── Seller ────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /products/seller:
 *   get:
 *     tags: [Products]
 *     summary: List seller's own products
 *     responses:
 *       200: { description: Success }
 */
router.get(
  "/seller",
  requireAuth,
  validate(listProductsQuerySchema, "query"),
  controller.listMyProducts,
);
router.post(
  "",
  requireAuth,
  validate(createProductSchema),
  controller.createProduct,
);

/**
 * @swagger
 * /products/seller/{id}:
 *   put:
 *     tags: [Products]
 *     summary: Update a product
 *     responses:
 *       200: { description: Success }
 *   delete:
 *     tags: [Products]
 *     summary: Archive a product
 *     responses:
 *       200: { description: Success }
 */
router.put(
  "/seller/:id",
  requireAuth,
  validate(updateProductSchema),
  controller.updateProduct,
);
router.delete("/seller/:id", requireAuth, controller.archiveProduct);

/**
 * @swagger
 * /products/seller/{id}/images:
 *   post:
 *     tags: [Products]
 *     summary: Upload product images (max 8)
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               images:
 *                 type: array
 *                 items: { type: string, format: binary }
 *     responses:
 *       200: { description: Success }
 *   delete:
 *     tags: [Products]
 *     summary: Delete a product image by URL
 *     responses:
 *       200: { description: Success }
 */
router.post(
  "/seller/:id/images",
  requireAuth,
  upload.array("images", 8),
  controller.uploadImages,
);
router.delete("/seller/:id/images", requireAuth, controller.deleteImage);

// ── Admin ─────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /products/admin:
 *   get:
 *     tags: [Products]
 *     summary: List all products across all sellers (admin)
 *     responses:
 *       200: { description: Success }
 */
router.get(
  "/admin",
  ...requireAdmin,
  validate(listProductsQuerySchema, "query"),
  controller.adminListProducts,
);

/**
 * @swagger
 * /products/admin/{id}/archive:
 *   patch:
 *     tags: [Products]
 *     summary: Force-archive a product (admin)
 *     responses:
 *       200: { description: Success }
 */
router.patch(
  "/admin/:id/archive",
  ...requireAdmin,
  controller.adminArchiveProduct,
);

export default router;
