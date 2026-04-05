import { Router } from "express";
import { validate } from "../../middleware/validate";
import {
  requireAuth,
  requireAdmin,
  requireSellerOrAdmin,
} from "../../middleware/auth";
import { upload } from "../../lib/upload";
import * as controller from "./product.controller";
import {
  createProductSchema,
  updateProductSchema,
  listProductsQuerySchema,
  deleteProductImageSchema,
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
 *               sellerId: { type: string, description: "Optional seller ID (Admin only)" }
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
 * /products/me:
 *   get:
 *     tags: [Products]
 *     summary: List own products (for Sellers and Admins)
 *     description: Returns products belonging to the logged-in seller, or products with no seller assigned if the user is an Admin.
 *     responses:
 *       200:
 *         description: List of products fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 message: { type: string }
 *                 data: { type: array, items: { $ref: '#/components/schemas/Product' } }
 */
router.get(
  "/me",
  ...requireSellerOrAdmin,
  validate(listProductsQuerySchema, "query"),
  controller.listMyProducts,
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

router.post(
  "",
  ...requireSellerOrAdmin,
  validate(createProductSchema),
  controller.createProduct,
);

/**
 * @swagger
 * /products/me/{id}:
 *   put:
 *     tags: [Products]
 *     summary: Update a product
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *               categoryId: { type: string }
 *               sellerId: { type: string, description: "Optional seller ID (Admin only)" }
 *               basePrice: { type: number }
 *               status: { type: string, enum: [draft, active, archived] }
 *     responses:
 *       200: { description: Success }
 *   delete:
 *     tags: [Products]
 *     summary: Archive a product
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200: { description: Success }
 */
router.put(
  "/me/:id",
  ...requireSellerOrAdmin,
  validate(updateProductSchema),
  controller.updateProduct,
);
router.delete("/me/:id", ...requireSellerOrAdmin, controller.archiveProduct);

/**
 * @swagger
 * /products/me/{id}/images:
 *   post:
 *     tags: [Products]
 *     summary: Upload product images (max 8)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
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
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               imageUrl: { type: string, description: "URL of the image to delete" }
 *             required: [imageUrl]
 *     responses:
 *       200: { description: Success }
 */
router.post(
  "/me/:id/images",
  ...requireSellerOrAdmin,
  upload.array("images", 8),
  controller.uploadImages,
);
router.delete(
  "/me/:id/images",
  ...requireSellerOrAdmin,
  validate(deleteProductImageSchema),
  controller.deleteImage,
);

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
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200: { description: Success }
 */
router.patch(
  "/admin/:id/archive",
  ...requireAdmin,
  controller.adminArchiveProduct,
);

export default router;
