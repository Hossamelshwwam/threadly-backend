import { Response } from "express";
import { AuthRequest } from "../../types";
import { asyncHandler } from "../../utils/asyncHandler";
import { sendSuccess } from "../../utils/response";
import * as cartService from "./cart.service";

export const getCart = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = await cartService.getCart(req.user!.userId);
  sendSuccess(res, data, "Cart fetched");
});

export const addToCart = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await cartService.addToCart(req.user!.userId, req.body);
    sendSuccess(res, data, "Item added to cart");
  },
);

export const updateCartItem = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await cartService.updateCartItem(
      req.user!.userId,
      req.params.inventoryId as string,
      req.body,
    );
    sendSuccess(res, data, "Cart updated");
  },
);

export const removeCartItem = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await cartService.removeCartItem(
      req.user!.userId,
      req.params.inventoryId as string,
    );
    sendSuccess(res, data, "Item removed from cart");
  },
);
