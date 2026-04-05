import { Router } from "express";
import { validate } from "../../middleware/validate";
import { requireAuth } from "../../middleware/auth";
import * as controller from "./inventory.controller";
import {
  createVariantSchema,
  updateVariantSchema,
  bulkCreateVariantsSchema,
} from "./inventory.schema";

/**
 * @swagger
 * tags:
 *   name: Inventory
 *   description: Product variant and stock management
 */

const router = Router();

/**
 * @swagger
 * /inventory/{productId}/variants:
 *   get:
 *     tags: [Inventory]
 *     summary: List all variants for a product
 *     security: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Success }
 */
router.get("/:productId/variants", controller.listVariants);

/**
 * @swagger
 * /inventory/{productId}/variants:
 *   post:
 *     tags: [Inventory]
 *     summary: Add a single variant to a product
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [sku, size, color, stock, price]
 *             properties:
 *               sku: { type: string }
 *               size: { type: string }
 *               color: { type: string }
 *               stock: { type: number }
 *               price: { type: number }
 *     responses:
 *       200: { description: Success }
 */
router.post(
  "/:productId/variants",
  requireAuth,
  validate(createVariantSchema),
  controller.createVariant,
);

/**
 * @swagger
 * /inventory/{productId}/variants/bulk:
 *   post:
 *     tags: [Inventory]
 *     summary: Bulk-add multiple variants at once
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [variants]
 *             properties:
 *               variants:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [sku, size, color, stock, price]
 *                   properties:
 *                     sku: { type: string }
 *                     size: { type: string }
 *                     color: { type: string }
 *                     stock: { type: number }
 *                     price: { type: number }
 *     responses:
 *       200: { description: Success }
 */
router.post(
  "/:productId/variants/bulk",
  requireAuth,
  validate(bulkCreateVariantsSchema),
  controller.bulkCreateVariants,
);

/**
 * @swagger
 * /inventory/variants/{variantId}:
 *   put:
 *     tags: [Inventory]
 *     summary: Update a variant (size, color, price, stock)
 *     parameters:
 *       - in: path
 *         name: variantId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               size: { type: string }
 *               color: { type: string }
 *               stock: { type: number }
 *               price: { type: number }
 *     responses:
 *       200: { description: Success }
 *   delete:
 *     tags: [Inventory]
 *     summary: Delete a variant (blocked if has reserved stock)
 *     parameters:
 *       - in: path
 *         name: variantId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Success }
 */
router.put(
  "/variants/:variantId",
  requireAuth,
  validate(updateVariantSchema),
  controller.updateVariant,
);
router.delete("/variants/:variantId", requireAuth, controller.deleteVariant);

/**
 * @swagger
 * /inventory/variants/{variantId}/restock:
 *   patch:
 *     tags: [Inventory]
 *     summary: Add stock to a variant
 *     parameters:
 *       - in: path
 *         name: variantId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [quantity]
 *             properties:
 *               quantity: { type: number, minimum: 1 }
 *     responses:
 *       200: { description: Success }
 */
router.patch(
  "/variants/:variantId/restock",
  requireAuth,
  controller.restockVariant,
);

export default router;
