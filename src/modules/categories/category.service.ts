import { Category } from "../../models";
import { AppError } from "../../middleware/errorHandler";
import { slugify, uniqueSlug } from "../../utils/slugify";
import { uploadToCloudinary, deleteFromCloudinary } from "../../lib/upload";
import { CreateCategoryInput, UpdateCategoryInput } from "./category.schema";
import { ICategory } from "@/models/Category";

export const createCategory = async (input: CreateCategoryInput) => {
  if (input.parentId) {
    const parent = await Category.findById(input.parentId);
    if (!parent) throw new AppError("Parent category not found", 404);
  }

  let slug = slugify(input.name);
  const existing = await Category.findOne({ slug });
  if (existing) slug = uniqueSlug(input.name, Date.now().toString().slice(-4));

  const category = await Category.create({
    name: input.name,
    slug,
    parentId: input.parentId ?? null,
    isActive: input.isActive,
  });

  return category;
};

export const uploadCategoryImage = async (
  categoryId: string,
  buffer: Buffer,
) => {
  const category = await Category.findById(categoryId);
  if (!category) throw new AppError("Category not found", 404);

  if (category.image)
    await deleteFromCloudinary(category.image).catch(() => null);

  category.image = await uploadToCloudinary(buffer, "categories");
  await category.save();
  return { image: category.image };
};

export const updateCategory = async (
  categoryId: string,
  input: UpdateCategoryInput,
) => {
  const category = await Category.findById(categoryId);
  if (!category) throw new AppError("Category not found", 404);

  if (input.parentId !== undefined) {
    if (input.parentId !== null) {
      if (input.parentId === categoryId)
        throw new AppError("A category cannot be its own parent", 400);
      const parent = await Category.findById(input.parentId);
      if (!parent) throw new AppError("Parent category not found", 404);
    }
    category.parentId = input.parentId as never;
  }

  if (input.name && input.name !== category.name) {
    let slug = slugify(input.name);
    const existing = await Category.findOne({
      slug,
      _id: { $ne: category._id },
    });
    if (existing)
      slug = uniqueSlug(input.name, Date.now().toString().slice(-4));
    category.name = input.name;
    category.slug = slug;
  }

  if (input.isActive !== undefined) category.isActive = input.isActive;

  await category.save();
  return category;
};

export const deleteCategory = async (categoryId: string) => {
  const category = await Category.findById(categoryId);
  if (!category) throw new AppError("Category not found", 404);

  const hasChildren = await Category.findOne({ parentId: categoryId });
  if (hasChildren)
    throw new AppError("Cannot delete a category that has subcategories", 400);

  const { Product } = await import("../../models");
  const hasProducts = await Product.findOne({ categoryId });
  if (hasProducts)
    throw new AppError("Cannot delete a category that has products", 400);

  await category.deleteOne();
};

export const listCategories = async (activeOnly = true) => {
  const filter = activeOnly ? { isActive: true } : {};

  // We don't populate parentId here because building a nested tree
  // will inherently place children inside their actual parent objects.
  const categories = await Category.find(filter).sort({ name: 1 });

  const categoryMap = new Map();
  const tree: ICategory[] = [];

  // First pass: map all categories by their stringified _id
  categories.forEach((doc) => {
    categoryMap.set(doc._id.toString(), { ...doc.toJSON(), children: [] });
  });

  // Second pass: place each category inside its parent's children array
  categoryMap.forEach((category) => {
    if (category.parentId) {
      const parentIdStr = category.parentId.toString();
      const parentNode = categoryMap.get(parentIdStr);

      if (parentNode) {
        parentNode.children.push(category);
      } else {
        // Parent might not exist (e.g. if activeOnly=true and parent is inactive)
        tree.push(category);
      }
    } else {
      tree.push(category); // No parentId means it's a top-level root
    }
  });

  return tree;
};

export const getCategoryBySlug = async (slug: string) => {
  const categories = await Category.find({ isActive: true }).sort({ name: 1 });
  const categoryMap = new Map();
  let targetCategory: any = null;

  // First pass: map all categories & find target
  categories.forEach((doc) => {
    const data = { ...doc.toJSON(), children: [] };
    if (data.slug === slug) targetCategory = data;
    categoryMap.set(doc._id.toString(), data);
  });

  if (!targetCategory) throw new AppError("Category not found", 404);

  // Second pass: nest children into their parents
  categories.forEach((doc) => {
    const category = categoryMap.get(doc._id.toString());
    if (category.parentId) {
      const parentIdStr = category.parentId.toString();
      const parentNode = categoryMap.get(parentIdStr);
      if (parentNode) {
        parentNode.children.push(category);
      }
    }
  });

  // Emulate the populate for the parentId of the target category
  if (targetCategory.parentId) {
    const parentNode = categoryMap.get(targetCategory.parentId.toString());
    if (parentNode) {
      targetCategory.parentId = {
        _id: parentNode._id,
        name: parentNode.name,
        slug: parentNode.slug,
      };
    }
  }

  return targetCategory;
};

export const adminListCategories = async () => {
  const categories = await Category.find()
    .populate("parentId", "name slug")
    .sort({ name: 1 });

  return categories;
};
