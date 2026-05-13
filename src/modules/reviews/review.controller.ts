import { Response } from "express";
import { AuthRequest } from "../../types";
import { asyncHandler } from "../../utils/asyncHandler";
import { sendSuccess, sendError } from "../../utils/response";
import * as reviewService from "./review.service";

export const createReview = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const imageBuffers = req.files
      ? (req.files as Express.Multer.File[]).map((f) => f.buffer)
      : [];
    const data = await reviewService.createReview(
      req.user!.userId,
      req.body,
      imageBuffers,
    );
    sendSuccess(res, data, "Review submitted", 201);
  },
);

export const listProductReviews = asyncHandler(async (req, res: Response) => {
  const data = await reviewService.listProductReviews(
    req.params.productId as string,
    req.query as never,
  );
  sendSuccess(res, data, "Reviews fetched");
});

export const getReview = asyncHandler(async (req, res: Response) => {
  const data = await reviewService.getReview(req.params.id as string);
  sendSuccess(res, data, "Review fetched");
});

export const deleteReview = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    await reviewService.deleteReview(req.user!.userId, req.params.id as string);
    sendSuccess(res, null, "Review deleted");
  },
);

export const listSellerReviews = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await reviewService.listSellerReviews(
      req.user!.userId,
      req.query as never,
    );
    sendSuccess(res, data.reviews, "Reviews fetched", 200, data.pagination);
  },
);

export const adminDeleteReview = asyncHandler(async (req, res: Response) => {
  await reviewService.adminDeleteReview(req.params.id as string);
  sendSuccess(res, null, "Review deleted by admin");
});
