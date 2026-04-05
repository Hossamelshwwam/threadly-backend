import { Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { sendSuccess } from "../../utils/response";
import * as categoryService from "./category.service";

export const createCategory = asyncHandler(async (req, res: Response) => {
  const data = await categoryService.createCategory(req.body);
  sendSuccess(res, data, "Category created", 201);
});

export const uploadCategoryImage = asyncHandler(async (req, res: Response) => {
  if (!req.file) {
    const { sendError } = await import("../../utils/response");
    return sendError(res, "No file uploaded", 400);
  }
  const data = await categoryService.uploadCategoryImage(
    req.params.id as string,
    req.file.buffer,
  );
  sendSuccess(res, data, "Image uploaded");
});

export const updateCategory = asyncHandler(async (req, res: Response) => {
  const data = await categoryService.updateCategory(
    req.params.id as string,
    req.body,
  );
  sendSuccess(res, data, "Category updated");
});

export const deleteCategory = asyncHandler(async (req, res: Response) => {
  await categoryService.deleteCategory(req.params.id as string);
  sendSuccess(res, null, "Category deleted");
});

export const listCategories = asyncHandler(async (req, res: Response) => {
  const data = await categoryService.listCategories(true);
  sendSuccess(res, data, "Categories fetched");
});

export const getCategoryBySlug = asyncHandler(async (req, res: Response) => {
  const data = await categoryService.getCategoryBySlug(
    req.params.slug as string,
  );
  sendSuccess(res, data, "Category fetched");
});

export const adminListCategories = asyncHandler(async (req, res: Response) => {
  console.log("data");
  const data = await categoryService.adminListCategories();

  sendSuccess(res, data, "Categories fetched");
});
