import { Router } from "express";
import { validate } from "../../middleware/validate";
import { requireAuth, requireAdmin, requireRole } from "../../middleware/auth";
import * as controller from "./order.controller";
import {
  placeOrderSchema,
  updateOrderItemStatusSchema,
  adminUpdateOrderSchema,
  listOrdersQuerySchema,
} from "./order.schema";

/**
 * @swagger
 * tags:
 *   name: Orders
 *   description: Order and order item management
 *
 * components:
 *   schemas:
 *     ShippingAddress:
 *       type: object
 *       required: [fullName, street, city, postalCode, country]
 *       properties:
 *         fullName:   { type: string, example: "Hossam Ali" }
 *         street:     { type: string, example: "12 Tahrir Square" }
 *         city:       { type: string, example: "Cairo" }
 *         state:      { type: string, example: "Cairo Governorate" }
 *         postalCode: { type: string, example: "11511" }
 *         country:    { type: string, example: "Egypt" }
 *         phone:      { type: string, example: "+201001234567" }
 *     OrderItem:
 *       type: object
 *       properties:
 *         _id:          { type: string }
 *         orderId:      { type: string }
 *         productName:  { type: string }
 *         productImage: { type: string }
 *         size:         { type: string }
 *         color:        { type: string }
 *         quantity:     { type: integer }
 *         unitPrice:    { type: number }
 *         total:        { type: number }
 *         status:       { type: string, enum: [pending, processing, shipped, delivered, cancelled] }
 *         trackingNumber: { type: string, nullable: true }
 *     Order:
 *       type: object
 *       properties:
 *         _id:           { type: string }
 *         orderNumber:   { type: string, example: "TH-20260405-0001" }
 *         status:        { type: string, enum: [pending, confirmed, partially_shipped, shipped, delivered, cancelled] }
 *         paymentStatus: { type: string, enum: [unpaid, paid, refunded] }
 *         paymentMethod: { type: string, enum: [credit_card, cash_on_delivery] }
 *         subtotal:      { type: number }
 *         total:         { type: number }
 *         shippingAddress: { $ref: '#/components/schemas/ShippingAddress' }
 *         createdAt:     { type: string, format: date-time }
 */

const router = Router();

// ── Buyer ─────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /orders:
 *   post:
 *     tags: [Orders]
 *     summary: Place an order from current cart
 *     description: |
 *       Atomically validates stock, reserves inventory, creates the Order and all
 *       OrderItems, then clears the cart. Uses a MongoDB session transaction.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [shippingAddress, paymentMethod]
 *             properties:
 *               shippingAddress: { $ref: '#/components/schemas/ShippingAddress' }
 *               paymentMethod:
 *                 type: string
 *                 enum: [credit_card, cash_on_delivery]
 *                 example: cash_on_delivery
 *     responses:
 *       201:
 *         description: Order placed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string, example: "Order placed successfully" }
 *                 data:
 *                   type: object
 *                   properties:
 *                     order:      { $ref: '#/components/schemas/Order' }
 *                     orderItems:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/OrderItem' }
 *       400:
 *         description: Cart is empty or insufficient stock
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
  "/",
  requireAuth,
  validate(placeOrderSchema),
  controller.placeOrder,
);

/**
 * @swagger
 * /orders:
 *   get:
 *     tags: [Orders]
 *     summary: List current buyer's orders
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, confirmed, partially_shipped, shipped, delivered, cancelled] }
 *       - in: query
 *         name: paymentStatus
 *         schema: { type: string, enum: [unpaid, paid, refunded] }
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
 *         description: Paginated order list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:    { type: boolean, example: true }
 *                 data:       { type: array, items: { $ref: '#/components/schemas/Order' } }
 *                 pagination: { $ref: '#/components/schemas/Pagination' }
 *       401: { description: Unauthorized }
 */
router.get(
  "/",
  requireAuth,
  validate(listOrdersQuerySchema, "query"),
  controller.listMyOrders,
);

/**
 * @swagger
 * /orders/get-order/{id}:
 *   get:
 *     tags: [Orders]
 *     summary: Get a single order with all its items
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Order with items
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   type: object
 *                   properties:
 *                     order: { $ref: '#/components/schemas/Order' }
 *                     items:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/OrderItem' }
 *       403: { description: Forbidden — not your order }
 *       404: { description: Order not found }
 */
router.get("/get-order/:id", requireAuth, controller.getMyOrder);

/**
 * @swagger
 * /orders/items/{itemId}/cancel:
 *   put:
 *     tags: [Orders]
 *     summary: Cancel a single order item
 *     description: Only allowed when item status is pending or processing. Releases reserved stock atomically.
 *     parameters:
 *       - in: path
 *         name: itemId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Item cancelled
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:    { $ref: '#/components/schemas/OrderItem' }
 *       400: { description: Item cannot be cancelled at current status }
 *       403: { description: Forbidden }
 *       404: { description: Item not found }
 */
router.put("/items/:itemId/cancel", requireAuth, controller.cancelOrderItem);

/**
 * @swagger
 * /orders/pending-reviews:
 *   get:
 *     tags: [Orders]
 *     summary: Get delivered order items not yet reviewed by the buyer
 *     responses:
 *       200:
 *         description: List of delivered unreviewed order items
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/OrderItem' }
 *       401: { description: Unauthorized }
 */
router.get("/pending-reviews", requireAuth, controller.getPendingReviews);

// ── Seller ────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /orders/seller:
 *   get:
 *     tags: [Orders]
 *     summary: List all order items assigned to this seller
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, processing, shipped, delivered, cancelled] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: Paginated order items with order and product context
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:    { type: boolean, example: true }
 *                 data:       { type: array, items: { $ref: '#/components/schemas/OrderItem' } }
 *                 pagination: { $ref: '#/components/schemas/Pagination' }
 *       401: { description: Unauthorized }
 *       404: { description: Seller profile not found }
 */
router.get(
  "/seller",
  requireAuth,
  requireRole("seller"),
  validate(listOrdersQuerySchema, "query"),
  controller.listSellerOrderItems,
);

/**
 * @swagger
 * /orders/seller/items/{itemId}/status:
 *   put:
 *     tags: [Orders]
 *     summary: Update order item status (seller)
 *     description: |
 *       Valid transitions:
 *       - pending → processing | cancelled
 *       - processing → shipped | cancelled
 *       - shipped → delivered
 *
 *       On **delivered**: stock is decremented, reserved released, and a SellerPayout record is auto-created.
 *       On **cancelled**: reserved stock is released.
 *       Parent Order status is automatically synced after every update.
 *     parameters:
 *       - in: path
 *         name: itemId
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
 *                 enum: [processing, shipped, delivered, cancelled]
 *                 example: shipped
 *               trackingNumber:
 *                 type: string
 *                 example: "EG123456789"
 *                 description: Optional — recommended when setting status to shipped
 *     responses:
 *       200:
 *         description: Status updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:    { $ref: '#/components/schemas/OrderItem' }
 *       400: { description: Invalid status transition }
 *       403: { description: Forbidden — not your order item }
 *       404: { description: Item not found }
 */
router.put(
  "/seller/items/:itemId/status",
  requireAuth,
  validate(updateOrderItemStatusSchema),
  controller.updateOrderItemStatus,
);

// ── Admin ─────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /orders/admin/items/{itemId}/status:
 *   put:
 *     tags: [Orders]
 *     summary: Update order item status (admin)
 *     description: |
 *       Admin can update any order item regardless of which seller it belongs to.
 *       Valid transitions:
 *       - pending → processing | cancelled
 *       - processing → shipped | cancelled
 *       - shipped → delivered
 *
 *       On **delivered**: stock is decremented, reserved released, and a SellerPayout
 *       record is auto-created if the item belongs to a seller.
 *       On **cancelled**: reserved stock is released.
 *       Parent Order status is automatically synced after every update.
 *     parameters:
 *       - in: path
 *         name: itemId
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
 *                 enum: [processing, shipped, delivered, cancelled]
 *                 example: shipped
 *               trackingNumber:
 *                 type: string
 *                 example: "EG123456789"
 *     responses:
 *       200:
 *         description: Status updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:    { $ref: '#/components/schemas/OrderItem' }
 *       400: { description: Invalid status transition }
 *       404: { description: Item not found }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden — admin only }
 */
router.put(
  "/admin/items/:itemId/status",
  ...requireAdmin,
  validate(updateOrderItemStatusSchema),
  controller.adminUpdateOrderItemStatus,
);

/**
 * @swagger
 * /orders/admin:
 *   get:
 *     tags: [Orders]
 *     summary: List all orders across the platform (admin)
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string }
 *       - in: query
 *         name: paymentStatus
 *         schema: { type: string }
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
 *         description: Paginated orders with buyer info
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:    { type: boolean, example: true }
 *                 data:       { type: array, items: { $ref: '#/components/schemas/Order' } }
 *                 pagination: { $ref: '#/components/schemas/Pagination' }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden — admin only }
 */
router.get(
  "/admin",
  ...requireAdmin,
  validate(listOrdersQuerySchema, "query"),
  controller.adminListOrders,
);

/**
 * @swagger
 * /orders/admin/{id}:
 *   get:
 *     tags: [Orders]
 *     summary: Get full order detail with all items (admin)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Full order detail
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   type: object
 *                   properties:
 *                     order: { $ref: '#/components/schemas/Order' }
 *                     items:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/OrderItem' }
 *       404: { description: Order not found }
 */
router.get("/admin/:id", ...requireAdmin, controller.adminGetOrder);

/**
 * @swagger
 * /orders/admin/{id}:
 *   patch:
 *     tags: [Orders]
 *     summary: Update order payment status or overall status (admin)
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
 *             properties:
 *               paymentStatus:
 *                 type: string
 *                 enum: [unpaid, paid, refunded]
 *                 example: paid
 *               status:
 *                 type: string
 *                 enum: [pending, confirmed, partially_shipped, shipped, delivered, cancelled]
 *     responses:
 *       200:
 *         description: Order updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:    { $ref: '#/components/schemas/Order' }
 *       400: { description: Validation error }
 *       404: { description: Order not found }
 */
router.patch(
  "/admin/:id",
  ...requireAdmin,
  validate(adminUpdateOrderSchema),
  controller.adminUpdateOrder,
);

export default router;
