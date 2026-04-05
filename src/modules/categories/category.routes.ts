import { Router } from "express";
import { validate } from "../../middleware/validate";
import { requireAdmin } from "../../middleware/auth";
import { upload } from "../../lib/upload";
import * as controller from "./category.controller";
import { createCategorySchema, updateCategorySchema } from "./category.schema";

/**
 * @swagger
 * tags:
 *   name: Categories
 *   description: Product category management
 *
 * components:
 *   schemas:
 *     Category:
 *       type: object
 *       properties:
 *         _id:       { type: string, example: "64a1f2b3c4d5e6f7a8b9c0d1" }
 *         name:      { type: string, example: "T-Shirts" }
 *         slug:      { type: string, example: "t-shirts" }
 *         parentId:  { type: string, nullable: true, example: "64a1f2b3c4d5e6f7a8b9c0d0" }
 *         image:     { type: string, nullable: true, example: "https://res.cloudinary.com/..." }
 *         isActive:  { type: boolean, example: true }
 *         createdAt: { type: string, format: date-time }
 *         updatedAt: { type: string, format: date-time }
 *     CategoryTree:
 *       allOf:
 *         - $ref: '#/components/schemas/Category'
 *         - type: object
 *           properties:
 *             children:
 *               type: array
 *               items: { $ref: '#/components/schemas/Category' }
 */

const router = Router();

// ── Public ────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /categories:
 *   get:
 *     tags: [Categories]
 *     summary: List all active categories as a tree
 *     security: []
 *     responses:
 *       200:
 *         description: Nested category tree
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string, example: "Categories fetched" }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/CategoryTree' }
 */
router.get("/", controller.listCategories);

/**
 * @swagger
 * /categories/admin:
 *   get:
 *     tags: [Categories]
 *     summary: List ALL categories including inactive ones (admin)
 *     responses:
 *       200:
 *         description: Flat list of all categories
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Category' }
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       403:
 *         description: Forbidden — admin only
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get("/admin", ...requireAdmin, controller.adminListCategories);

/**
 * @swagger
 * /categories/{slug}:
 *   get:
 *     tags: [Categories]
 *     summary: Get a single active category by slug with its children
 *     security: []
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema: { type: string }
 *         description: URL-safe category slug e.g. "t-shirts"
 *     responses:
 *       200:
 *         description: Category with children
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:    { $ref: '#/components/schemas/CategoryTree' }
 *       404:
 *         description: Category not found
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get("/:slug", controller.getCategoryBySlug);

// ── Admin ─────────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /categories/admin:
 *   post:
 *     tags: [Categories]
 *     summary: Create a new category (admin)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 60
 *                 example: "Oversized Tees"
 *               parentId:
 *                 type: string
 *                 nullable: true
 *                 description: ObjectId of parent category (omit for top-level)
 *                 example: "64a1f2b3c4d5e6f7a8b9c0d0"
 *               isActive:
 *                 type: boolean
 *                 default: true
 *     responses:
 *       201:
 *         description: Category created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string, example: "Category created" }
 *                 data:    { $ref: '#/components/schemas/Category' }
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       401: { description: Unauthorized }
 *       403: { description: Forbidden — admin only }
 *       404:
 *         description: Parent category not found
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       409:
 *         description: Category name/slug already exists
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.post(
  "/admin",
  ...requireAdmin,
  validate(createCategorySchema),
  controller.createCategory,
);

/**
 * @swagger
 * /categories/admin/{id}/image:
 *   patch:
 *     tags: [Categories]
 *     summary: Upload or replace a category image (admin)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Category ObjectId
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [image]
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Image file (max 5 MB, images only)
 *     responses:
 *       200:
 *         description: Image uploaded
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   type: object
 *                   properties:
 *                     image: { type: string, example: "https://res.cloudinary.com/..." }
 *       400: { description: No file uploaded or invalid file type }
 *       404: { description: Category not found }
 *       503: { description: Cloudinary not configured }
 */
router.patch(
  "/admin/:id/image",
  ...requireAdmin,
  upload.single("image"),
  controller.uploadCategoryImage,
);

/**
 * @swagger
 * /categories/admin/{id}:
 *   put:
 *     tags: [Categories]
 *     summary: Update a category (admin)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Category ObjectId
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 60
 *                 example: "Slim Fit Tees"
 *               parentId:
 *                 type: string
 *                 nullable: true
 *                 description: Set to null to make it a top-level category
 *                 example: null
 *               isActive:
 *                 type: boolean
 *                 example: false
 *     responses:
 *       200:
 *         description: Category updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:    { $ref: '#/components/schemas/Category' }
 *       400:
 *         description: Validation error or circular parent reference
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       404: { description: Category or parent not found }
 */
router.put(
  "/admin/:id",
  ...requireAdmin,
  validate(updateCategorySchema),
  controller.updateCategory,
);

/**
 * @swagger
 * /categories/admin/{id}:
 *   delete:
 *     tags: [Categories]
 *     summary: Delete a category (admin)
 *     description: Blocked if the category has subcategories or products linked to it
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Category ObjectId
 *     responses:
 *       200:
 *         description: Category deleted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string, example: "Category deleted" }
 *       400:
 *         description: Category has subcategories or products — cannot delete
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       404: { description: Category not found }
 */
router.delete("/admin/:id", ...requireAdmin, controller.deleteCategory);

export default router;
