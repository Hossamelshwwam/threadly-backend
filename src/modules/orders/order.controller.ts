import { Response } from "express";
import { AuthRequest } from "../../types";
import { asyncHandler } from "../../utils/asyncHandler";
import { sendSuccess } from "../../utils/response";
import * as orderService from "./order.service";

export const placeOrder = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await orderService.placeOrder(req.user!.userId, req.body);
    sendSuccess(res, data, "Order placed successfully", 201);
  },
);

export const getMyOrder = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await orderService.getOrderById(
      req.user!.userId,
      req.params.id as string,
    );
    sendSuccess(res, data, "Order fetched");
  },
);

export const listMyOrders = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    console.log(req.user!.userId);
    const data = await orderService.listMyOrders(
      req.user!.userId,
      req.query as never,
    );
    sendSuccess(res, data.orders, "Orders fetched", 200, data.pagination);
  },
);

export const cancelOrderItem = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await orderService.cancelOrderItem(
      req.user!.userId,
      req.params.itemId as string,
    );
    sendSuccess(res, data, "Order item cancelled");
  },
);

export const getPendingReviews = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await orderService.getPendingReviews(req.user!.userId);
    sendSuccess(res, data, "Pending reviews fetched");
  },
);

export const listSellerOrderItems = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await orderService.listSellerOrderItems(
      req.user!.userId,
      req.query as never,
    );
    sendSuccess(res, data.items, "Order items fetched", 200, data.pagination);
  },
);

export const updateOrderItemStatus = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await orderService.updateOrderItemStatus(
      req.user!.userId,
      req.params.itemId as string,
      req.body,
    );
    sendSuccess(res, data, "Order item status updated");
  },
);

export const adminUpdateOrderItemStatus = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await orderService.adminUpdateOrderItemStatus(
      req.params.itemId as string,
      req.body,
    );
    sendSuccess(res, data, "Order item status updated");
  },
);

export const adminListOrders = asyncHandler(async (req, res: Response) => {
  const data = await orderService.adminListOrders(req.query as never);
  sendSuccess(res, data.orders, "Orders fetched", 200, data.pagination);
});

export const adminGetOrder = asyncHandler(async (req, res: Response) => {
  const data = await orderService.adminGetOrder(req.params.id as string);
  sendSuccess(res, data, "Order fetched");
});

export const adminUpdateOrder = asyncHandler(async (req, res: Response) => {
  const data = await orderService.adminUpdateOrder(
    req.params.id as string,
    req.body,
  );
  sendSuccess(res, data, "Order updated");
});
