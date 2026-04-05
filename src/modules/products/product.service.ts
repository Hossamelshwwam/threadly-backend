import { Product, SellerProfile, Category, Inventory } from "../../models";
import { AppError } from "../../middleware/errorHandler";
import { slugify, uniqueSlug } from "../../utils/slugify";
import { getPagination, buildPaginationMeta } from "../../utils/pagination";
import { uploadToCloudinary, deleteFromCloudinary } from "../../lib/upload";
import {
  CreateProductInput,
  UpdateProductInput,
  ListProductsQuery,
} from "./product.schema";

// ── helpers ───────────────────────────────────────────────────────────────────
const getApprovedSeller = async (userId: string, role: string) => {
  if (role === "admin") return null;
  const seller = await SellerProfile.findOne({ userId });
  if (!seller) throw new AppError("Seller profile not found", 404);
  if (seller.status !== "approved")
    throw new AppError("Your store is not approved yet", 403);
  return seller;
};

const assertProductOwner = async (
  productId: string,
  sellerId: string | null,
  role: string,
) => {
  const product = await Product.findById(productId);
  if (!product) throw new AppError("Product not found", 404);
  if (role !== "admin" && product.sellerId.toString() !== sellerId)
    throw new AppError("Forbidden", 403);
  return product;
};

// ── Create ────────────────────────────────────────────────────────────────────
export const createProduct = async (
  userId: string,
  role: string,
  input: CreateProductInput,
) => {
  const seller = await getApprovedSeller(userId, role);

  if (role === "admin" && input.sellerId) {
    const sellerExists = await SellerProfile.findById(input.sellerId);
    if (!sellerExists) throw new AppError("Seller not found", 404);
  }

  const category = await Category.findById(input.categoryId);
  if (!category || !category.isActive)
    throw new AppError("Category not found", 404);

  let slug = slugify(input.name);
  const slugExists = await Product.findOne({ slug });
  if (slugExists)
    slug = uniqueSlug(input.name, Date.now().toString().slice(-5));

  const product = await Product.create({
    sellerId: role === "admin" ? input.sellerId || null : seller?._id,
    categoryId: input.categoryId,
    name: input.name,
    slug,
    description: input.description,
    basePrice: input.basePrice,
    status: input.status,
    attributes: input.attributes,
  });

  return product;
};

// ── Upload images ─────────────────────────────────────────────────────────────
export const uploadProductImages = async (
  userId: string,
  role: string,
  productId: string,
  buffers: Buffer[],
) => {
  const seller = await getApprovedSeller(userId, role);
  const product = await assertProductOwner(
    productId,
    seller?._id?.toString() ?? null,
    role,
  );

  if (product.images.length + buffers.length > 8)
    throw new AppError(
      `Cannot exceed 8 images. Currently has ${product.images.length}.`,
      400,
    );

  const urls = await Promise.all(
    buffers.map((b) => uploadToCloudinary(b, "products")),
  );
  product.images.push(...urls);
  await product.save();
  return { images: product.images };
};

// ── Delete single image ───────────────────────────────────────────────────────
export const deleteProductImage = async (
  userId: string,
  role: string,
  productId: string,
  imageUrl: string,
) => {
  const seller = await getApprovedSeller(userId, role);
  const product = await assertProductOwner(
    productId,
    seller?._id?.toString() ?? null,
    role,
  );

  if (!product.images.includes(imageUrl))
    throw new AppError("Image not found on this product", 404);

  await deleteFromCloudinary(imageUrl).catch(() => null);
  product.images = product.images.filter((img) => img !== imageUrl);
  await product.save();
  return { images: product.images };
};

// ── Update ────────────────────────────────────────────────────────────────────
export const updateProduct = async (
  userId: string,
  role: string,
  productId: string,
  input: UpdateProductInput,
) => {
  const seller = await getApprovedSeller(userId, role);
  const product = await assertProductOwner(
    productId,
    seller?._id?.toString() ?? null,
    role,
  );

  if (input.categoryId) {
    const category = await Category.findById(input.categoryId);
    if (!category || !category.isActive)
      throw new AppError("Category not found", 404);
    product.categoryId = category._id;
  }

  if (role === "admin" && input.sellerId) {
    const sellerExists = await SellerProfile.findById(input.sellerId);
    if (!sellerExists) throw new AppError("Seller not found", 404);
    product.sellerId = sellerExists._id as any;
  }

  if (input.name && input.name !== product.name) {
    let slug = slugify(input.name);
    const slugExists = await Product.findOne({
      slug,
      _id: { $ne: product._id },
    });
    if (slugExists)
      slug = uniqueSlug(input.name, Date.now().toString().slice(-5));
    product.name = input.name;
    product.slug = slug;
  }

  if (input.description !== undefined) product.description = input.description;
  if (input.basePrice !== undefined) product.basePrice = input.basePrice;
  if (input.status !== undefined) product.status = input.status;
  if (input.attributes !== undefined) product.attributes = input.attributes;

  await product.save();
  return product;
};

// ── Archive (soft delete) ─────────────────────────────────────────────────────
export const archiveProduct = async (
  userId: string,
  role: string,
  productId: string,
) => {
  const seller = await getApprovedSeller(userId, role);
  const product = await assertProductOwner(
    productId,
    seller?._id?.toString() ?? null,
    role,
  );
  product.status = "archived";
  await product.save();
  return product;
};

// ── Get single (public) ───────────────────────────────────────────────────────
export const getProductBySlug = async (slug: string) => {
  const product = await Product.findOne({ slug, status: "active" })
    .populate("categoryId", "name slug")
    .populate("sellerId", "storeName storeSlug logo rating");

  if (!product) throw new AppError("Product not found", 404);

  const variants = await Inventory.find({ productId: product._id }).select(
    "size color price stock reserved sku",
  );

  return { product, variants };
};

// ── List (public) ─────────────────────────────────────────────────────────────
export const listProducts = async (query: ListProductsQuery) => {
  const { skip, limit, page } = getPagination(query.page, query.limit);

  // Base filter — public sees only active
  const filter: Record<string, unknown> = { status: "active" };

  if (query.category) filter.categoryId = query.category;
  if (query.seller) filter.sellerId = query.seller;
  if (query.rating) filter.rating = { $gte: query.rating };
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.basePrice = {
      ...(query.minPrice !== undefined && { $gte: query.minPrice }),
      ...(query.maxPrice !== undefined && { $lte: query.maxPrice }),
    };
  }
  if (query.search) filter.$text = { $search: query.search };

  // If filtering by size/color we need to join through Inventory
  if (query.size || query.color) {
    const inventoryFilter: Record<string, unknown> = {};
    if (query.size)
      inventoryFilter.size = { $regex: query.size, $options: "i" };
    if (query.color)
      inventoryFilter.color = { $regex: query.color, $options: "i" };
    const matchingInventory =
      await Inventory.find(inventoryFilter).distinct("productId");
    filter._id = { $in: matchingInventory };
  }

  const sortMap: Record<string, Record<string, 1 | -1>> = {
    newest: { createdAt: -1 },
    price_asc: { basePrice: 1 },
    price_desc: { basePrice: -1 },
    rating: { rating: -1 },
  };
  const sort = sortMap[query.sort as string] ?? sortMap.newest;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("categoryId", "name slug")
      .populate("sellerId", "storeName storeSlug logo")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return { products, pagination: buildPaginationMeta(total, page, limit) };
};

// ── Seller: list own products ─────────────────────────────────────────────────
export const listMyProducts = async (
  userId: string,
  role: string,
  query: ListProductsQuery,
) => {
  const seller = await SellerProfile.findOne({ userId });
  if (!seller && role !== "admin")
    throw new AppError("Seller profile not found", 404);

  const { skip, limit, page } = getPagination(query.page, query.limit);

  const filter: Record<string, unknown> = seller
    ? { sellerId: seller._id }
    : { sellerId: null };
  if (query.status) filter.status = query.status;
  if (query.search) filter.$text = { $search: query.search };

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("categoryId", "name slug")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return { products, pagination: buildPaginationMeta(total, page, limit) };
};

// ── Admin: list all products ──────────────────────────────────────────────────
export const adminListProducts = async (query: ListProductsQuery) => {
  const { skip, limit, page } = getPagination(query.page, query.limit);

  const filter: Record<string, unknown> = {};
  if (query.status) filter.status = query.status;
  if (query.seller) filter.sellerId = query.seller;
  if (query.category) filter.categoryId = query.category;
  if (query.search) filter.$text = { $search: query.search };

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("categoryId", "name slug")
      .populate("sellerId", "storeName storeSlug status")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return { products, pagination: buildPaginationMeta(total, page, limit) };
};

// ── Admin: force archive ──────────────────────────────────────────────────────
export const adminArchiveProduct = async (productId: string) => {
  const product = await Product.findById(productId);
  if (!product) throw new AppError("Product not found", 404);
  product.status = "archived";
  await product.save();
  return product;
};
