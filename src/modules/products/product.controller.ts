import { Response } from "express";
import { AuthRequest } from "../../types";
import { asyncHandler } from "../../utils/asyncHandler";
import { sendSuccess } from "../../utils/response";
import * as productService from "./product.service";

export const createProduct = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await productService.createProduct(
      req.user!.userId,
      req.user!.role,
      req.body,
    );
    sendSuccess(res, data, "Product created", 201);
  },
);

export const uploadImages = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
      const { sendError } = await import("../../utils/response");
      return sendError(res, "No files uploaded", 400);
    }
    const buffers = (req.files as Express.Multer.File[]).map((f) => f.buffer);
    const data = await productService.uploadProductImages(
      req.user!.userId,
      req.user!.role,
      req.params.id as string,
      buffers,
    );
    sendSuccess(res, data, "Images uploaded");
  },
);

export const deleteImage = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { imageUrl } = req.body;
    if (!imageUrl) {
      const { sendError } = await import("../../utils/response");
      return sendError(res, "imageUrl is required", 400);
    }
    const data = await productService.deleteProductImage(
      req.user!.userId,
      req.user!.role,
      req.params.id as string,
      imageUrl,
    );
    sendSuccess(res, data, "Image deleted");
  },
);

export const updateProduct = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await productService.updateProduct(
      req.user!.userId,
      req.user!.role,
      req.params.id as string,
      req.body,
    );
    sendSuccess(res, data, "Product updated");
  },
);

export const archiveProduct = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await productService.archiveProduct(
      req.user!.userId,
      req.user!.role,
      req.params.id as string,
    );
    sendSuccess(res, data, "Product archived");
  },
);

export const getProductBySlug = asyncHandler(async (req, res: Response) => {
  const data = await productService.getProductBySlug(req.params.slug as string);
  sendSuccess(res, data, "Product fetched");
});

export const listProducts = asyncHandler(async (req, res: Response) => {
  const data = await productService.listProducts(req.query as never);
  sendSuccess(res, data.products, "Products fetched", 200, data.pagination);
});

export const listMyProducts = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await productService.listMyProducts(
      req.user!.userId,
      req.user!.role,
      req.query as never,
    );
    sendSuccess(res, data.products, "Products fetched", 200, data.pagination);
  },
);

export const adminListProducts = asyncHandler(async (req, res: Response) => {
  const data = await productService.adminListProducts(req.query as never);
  sendSuccess(res, data.products, "Products fetched", 200, data.pagination);
});

export const adminArchiveProduct = asyncHandler(async (req, res: Response) => {
  const data = await productService.adminArchiveProduct(
    req.params.id as string,
  );
  sendSuccess(res, data, "Product archived by admin");
});
