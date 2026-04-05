import { Response } from "express";
import { AuthRequest } from "../../types";
import { asyncHandler } from "../../utils/asyncHandler";
import { sendSuccess } from "../../utils/response";
import * as inventoryService from "./inventory.service";

export const createVariant = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await inventoryService.createVariant(
      req.user!.userId,
      req.user!.role,
      req.params.productId as string,
      req.body,
    );
    sendSuccess(res, data, "Variant created", 201);
  },
);

export const bulkCreateVariants = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await inventoryService.bulkCreateVariants(
      req.user!.userId,
      req.user!.role,
      req.params.productId as string,
      req.body,
    );
    sendSuccess(res, data, "Variants created", 201);
  },
);

export const listVariants = asyncHandler(async (req, res: Response) => {
  const data = await inventoryService.listVariants(
    req.params.productId as string,
  );
  sendSuccess(res, data, "Variants fetched");
});

export const updateVariant = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await inventoryService.updateVariant(
      req.user!.userId,
      req.user!.role,
      req.params.variantId as string,
      req.body,
    );
    sendSuccess(res, data, "Variant updated");
  },
);

export const deleteVariant = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    await inventoryService.deleteVariant(
      req.user!.userId,
      req.user!.role,
      req.params.variantId as string,
    );
    sendSuccess(res, null, "Variant deleted");
  },
);

export const restockVariant = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { quantity } = req.body;
    const data = await inventoryService.restockVariant(
      req.user!.userId,
      req.user!.role,
      req.params.variantId as string,
      Number(quantity),
    );
    sendSuccess(res, data, "Stock updated");
  },
);
