import { Router } from "express";
import { validate } from "../../middleware/validate";
import { requireAuth, requireAdmin } from "../../middleware/auth";
import * as controller from "./user.controller";
import {
  updateProfileSchema,
  changePasswordSchema,
  addAddressSchema,
  updateAddressSchema,
  adminListUsersQuerySchema,
  adminUpdateUserSchema,
} from "./user.schema";

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User profile and address management
 *
 * components:
 *   schemas:
 *     Address:
 *       type: object
 *       properties:
 *         _id:        { type: string }
 *         label:      { type: string, example: "Home" }
 *         street:     { type: string, example: "12 Tahrir Square" }
 *         city:       { type: string, example: "Cairo" }
 *         state:      { type: string }
 *         postalCode: { type: string, example: "11511" }
 *         country:    { type: string, example: "Egypt" }
 *         isDefault:  { type: boolean, example: true }
 *     UserProfile:
 *       type: object
 *       properties:
 *         _id:        { type: string }
 *         name:       { type: string }
 *         email:      { type: string }
 *         role:       { type: string, enum: [buyer, seller, admin] }
 *         phone:      { type: string }
 *         isVerified: { type: boolean }
 *         isActive:   { type: boolean }
 *         addresses:  { type: array, items: { $ref: '#/components/schemas/Address' } }
 *         createdAt:  { type: string, format: date-time }
 */

const router = Router();

// ── Profile ───────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /users/me:
 *   get:
 *     tags: [Users]
 *     summary: Get own profile
 *     responses:
 *       200:
 *         description: User profile
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:    { $ref: '#/components/schemas/UserProfile' }
 *       401: { description: Unauthorized }
 *   put:
 *     tags: [Users]
 *     summary: Update own profile (name, phone)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:  { type: string, minLength: 2, maxLength: 80 }
 *               phone: { type: string }
 *     responses:
 *       200:
 *         description: Profile updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:    { $ref: '#/components/schemas/UserProfile' }
 *       400: { description: Validation error }
 *       401: { description: Unauthorized }
 */
router.get("/me", requireAuth, controller.getMyProfile);
router.put(
  "/me",
  requireAuth,
  validate(updateProfileSchema),
  controller.updateMyProfile,
);

/**
 * @swagger
 * /users/me/change-password:
 *   patch:
 *     tags: [Users]
 *     summary: Change own password
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword: { type: string }
 *               newPassword:
 *                 type: string
 *                 minLength: 8
 *                 example: "NewSecret123"
 *     responses:
 *       200:
 *         description: Password changed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string, example: "Password changed successfully" }
 *       400: { description: Current password is incorrect }
 *       401: { description: Unauthorized }
 */
router.patch(
  "/me/change-password",
  requireAuth,
  validate(changePasswordSchema),
  controller.changePassword,
);

// ── Addresses ─────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /users/me/addresses:
 *   get:
 *     tags: [Users]
 *     summary: List all saved addresses
 *     responses:
 *       200:
 *         description: Address list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Address' }
 *       401: { description: Unauthorized }
 *   post:
 *     tags: [Users]
 *     summary: Add a new address (max 10)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [street, city, postalCode, country]
 *             properties:
 *               label:      { type: string, example: "Home" }
 *               street:     { type: string, example: "12 Tahrir Square" }
 *               city:       { type: string, example: "Cairo" }
 *               state:      { type: string }
 *               postalCode: { type: string, example: "11511" }
 *               country:    { type: string, example: "Egypt" }
 *               isDefault:  { type: boolean, default: false }
 *     responses:
 *       201:
 *         description: Address added — returns full address list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Address' }
 *       400: { description: Validation error or max 10 addresses reached }
 *       401: { description: Unauthorized }
 */
router.get("/me/addresses", requireAuth, controller.listAddresses);
router.post(
  "/me/addresses",
  requireAuth,
  validate(addAddressSchema),
  controller.addAddress,
);

/**
 * @swagger
 * /users/me/addresses/{id}:
 *   put:
 *     tags: [Users]
 *     summary: Update an address
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Address subdocument ObjectId
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               label:      { type: string }
 *               street:     { type: string }
 *               city:       { type: string }
 *               state:      { type: string }
 *               postalCode: { type: string }
 *               country:    { type: string }
 *               isDefault:  { type: boolean }
 *     responses:
 *       200:
 *         description: Address updated — returns full address list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Address' }
 *       404: { description: Address not found }
 *   delete:
 *     tags: [Users]
 *     summary: Delete an address
 *     description: If the deleted address was the default, the next address automatically becomes default.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Address deleted — returns updated list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Address' }
 *       404: { description: Address not found }
 */
router.put(
  "/me/addresses/:id",
  requireAuth,
  validate(updateAddressSchema),
  controller.updateAddress,
);
router.delete("/me/addresses/:id", requireAuth, controller.deleteAddress);

/**
 * @swagger
 * /users/me/addresses/{id}/default:
 *   patch:
 *     tags: [Users]
 *     summary: Set an address as default
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Default address updated — returns full address list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Address' }
 *       404: { description: Address not found }
 */
router.patch(
  "/me/addresses/:id/default",
  requireAuth,
  controller.setDefaultAddress,
);

// ── Admin ─────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /users/admin:
 *   get:
 *     tags: [Users]
 *     summary: List all users (admin)
 *     parameters:
 *       - in: query
 *         name: role
 *         schema: { type: string, enum: [buyer, seller, admin] }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *         description: Search by name or email
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: Paginated user list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:    { type: boolean, example: true }
 *                 data:       { type: array, items: { $ref: '#/components/schemas/UserProfile' } }
 *                 pagination: { $ref: '#/components/schemas/Pagination' }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden — admin only }
 */
router.get(
  "/admin",
  ...requireAdmin,
  validate(adminListUsersQuerySchema, "query"),
  controller.adminListUsers,
);

/**
 * @swagger
 * /users/admin/{id}:
 *   get:
 *     tags: [Users]
 *     summary: Get user detail with order stats (admin)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: User detail with stats and recent orders
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   type: object
 *                   properties:
 *                     user:   { $ref: '#/components/schemas/UserProfile' }
 *                     stats:
 *                       type: object
 *                       properties:
 *                         orderCount: { type: integer }
 *                         totalSpent: { type: number }
 *                     recentOrders:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/Order' }
 *       404: { description: User not found }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden — admin only }
 */
router.get("/admin/:id", ...requireAdmin, controller.adminGetUser);

/**
 * @swagger
 * /users/admin/{id}:
 *   patch:
 *     tags: [Users]
 *     summary: Suspend or reactivate a user (admin)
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
 *             required: [isActive]
 *             properties:
 *               isActive:
 *                 type: boolean
 *                 example: false
 *                 description: false = suspend, true = reactivate
 *     responses:
 *       200:
 *         description: User status updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string, example: "User suspended" }
 *                 data:    { $ref: '#/components/schemas/UserProfile' }
 *       403: { description: Cannot modify another admin }
 *       404: { description: User not found }
 */
router.patch(
  "/admin/:id",
  ...requireAdmin,
  validate(adminUpdateUserSchema),
  controller.adminUpdateUser,
);

export default router;
