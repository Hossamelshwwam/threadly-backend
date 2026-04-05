import { Response } from "express";
import { AuthRequest } from "../../types";
import { asyncHandler } from "../../utils/asyncHandler";
import { sendSuccess } from "../../utils/response";
import * as sellerService from "./seller.service";

export const registerSeller = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await sellerService.registerSeller(req.user!.userId, req.body);
    sendSuccess(
      res,
      data,
      "Store registered successfully. Awaiting admin approval.",
      201,
    );
  },
);

export const getMyProfile = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await sellerService.getMySellerProfile(req.user!.userId);
    sendSuccess(res, data, "Profile fetched");
  },
);

export const updateMyProfile = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await sellerService.updateSellerProfile(
      req.user!.userId,
      req.body,
    );
    sendSuccess(res, data, "Profile updated");
  },
);

export const uploadLogo = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.file) {
      const { sendError } = await import("../../utils/response");
      return sendError(res, "No file uploaded", 400);
    }
    const data = await sellerService.uploadSellerLogo(
      req.user!.userId,
      req.file.buffer,
    );
    sendSuccess(res, data, "Logo updated");
  },
);

export const uploadBanner = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.file) {
      const { sendError } = await import("../../utils/response");
      return sendError(res, "No file uploaded", 400);
    }
    const data = await sellerService.uploadSellerBanner(
      req.user!.userId,
      req.file.buffer,
    );
    sendSuccess(res, data, "Banner updated");
  },
);

export const getStorefront = asyncHandler(async (req, res: Response) => {
  const data = await sellerService.getPublicStorefront(
    req.params.slug as string,
  );
  sendSuccess(res, data, "Storefront fetched");
});

// ── Admin controllers ─────────────────────────────────────────────────────────

export const adminListSellers = asyncHandler(async (req, res: Response) => {
  const { page = 1, limit = 20, status } = req.query as Record<string, string>;
  const data = await sellerService.adminListSellers(
    Number(page),
    Number(limit),
    status,
  );
  sendSuccess(res, data.sellers, "Sellers fetched", 200, data.pagination);
});

export const adminGetSeller = asyncHandler(async (req, res: Response) => {
  const data = await sellerService.adminGetSeller(req.params.id as string);
  sendSuccess(res, data, "Seller fetched");
});

export const adminUpdateSellerStatus = asyncHandler(
  async (req, res: Response) => {
    const data = await sellerService.adminUpdateSellerStatus(
      req.params.id as string,
      req.body,
    );
    sendSuccess(res, data, `Seller ${req.body.status}`);
  },
);
