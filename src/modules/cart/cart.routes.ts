import { Router } from "express";
import { validate } from "../../middleware/validate";
import { requireAuth } from "../../middleware/auth";
import * as controller from "./cart.controller";
import { addToCartSchema, updateCartItemSchema } from "./cart.schema";

/**
 * @swagger
 * tags:
 *   name: Cart
 *   description: Shopping cart management
 *
 * components:
 *   schemas:
 *     CartItem:
 *       type: object
 *       properties:
 *         productId:
 *           type: object
 *           properties:
 *             _id:       { type: string }
 *             name:      { type: string }
 *             slug:      { type: string }
 *             images:    { type: array, items: { type: string } }
 *             basePrice: { type: number }
 *             sellerId:
 *               type: object
 *               properties:
 *                 storeName:  { type: string }
 *                 storeSlug:  { type: string }
 *         inventoryId:
 *           type: object
 *           properties:
 *             _id:      { type: string }
 *             size:     { type: string }
 *             color:    { type: string }
 *             price:    { type: number }
 *             stock:    { type: number }
 *             reserved: { type: number }
 *             sku:      { type: string }
 *         quantity:      { type: number }
 *         priceSnapshot: { type: number }
 *     Cart:
 *       type: object
 *       properties:
 *         items:     { type: array, items: { $ref: '#/components/schemas/CartItem' } }
 *         total:     { type: number, example: 599.97 }
 *         itemCount: { type: number, example: 3 }
 */

const router = Router();

/**
 * @swagger
 * /cart:
 *   get:
 *     tags: [Cart]
 *     summary: Get current user's cart
 *     description: Returns cart with fully populated product and variant details. Items whose product became inactive are automatically excluded from the response.
 *     responses:
 *       200:
 *         description: Cart fetched
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string, example: "Cart fetched" }
 *                 data:    { $ref: '#/components/schemas/Cart' }
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get("/", requireAuth, controller.getCart);

/**
 * @swagger
 * /cart/items:
 *   post:
 *     tags: [Cart]
 *     summary: Add an item to cart
 *     description: If the same variant already exists in the cart, quantity is incremented. Stock availability is validated before adding.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [productId, inventoryId, quantity]
 *             properties:
 *               productId:
 *                 type: string
 *                 example: "64a1f2b3c4d5e6f7a8b9c0d1"
 *                 description: Product ObjectId
 *               inventoryId:
 *                 type: string
 *                 example: "64a1f2b3c4d5e6f7a8b9c0d2"
 *                 description: Inventory variant ObjectId (specific size + color)
 *               quantity:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 100
 *                 example: 2
 *     responses:
 *       200:
 *         description: Item added — returns updated cart
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string, example: "Item added to cart" }
 *                 data:    { $ref: '#/components/schemas/Cart' }
 *       400:
 *         description: Variant does not belong to product or insufficient stock
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       404:
 *         description: Product or variant not found
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.post(
  "/items",
  requireAuth,
  validate(addToCartSchema),
  controller.addToCart,
);

/**
 * @swagger
 * /cart/items/{inventoryId}:
 *   put:
 *     tags: [Cart]
 *     summary: Update quantity of a cart item
 *     description: Replaces the quantity of the specified variant in the cart. Stock availability is re-validated.
 *     parameters:
 *       - in: path
 *         name: inventoryId
 *         required: true
 *         schema: { type: string }
 *         description: Inventory variant ObjectId of the item to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [quantity]
 *             properties:
 *               quantity:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 100
 *                 example: 3
 *     responses:
 *       200:
 *         description: Cart updated — returns updated cart
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string, example: "Cart updated" }
 *                 data:    { $ref: '#/components/schemas/Cart' }
 *       400:
 *         description: Insufficient stock
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       404:
 *         description: Cart or item not found
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.put(
  "/items/:inventoryId",
  requireAuth,
  validate(updateCartItemSchema),
  controller.updateCartItem,
);

/**
 * @swagger
 * /cart/items/{inventoryId}:
 *   delete:
 *     tags: [Cart]
 *     summary: Remove an item from cart
 *     parameters:
 *       - in: path
 *         name: inventoryId
 *         required: true
 *         schema: { type: string }
 *         description: Inventory variant ObjectId of the item to remove
 *     responses:
 *       200:
 *         description: Item removed — returns updated cart
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string, example: "Item removed from cart" }
 *                 data:    { $ref: '#/components/schemas/Cart' }
 *       404:
 *         description: Cart or item not found
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.delete("/items/:inventoryId", requireAuth, controller.removeCartItem);

export default router;
