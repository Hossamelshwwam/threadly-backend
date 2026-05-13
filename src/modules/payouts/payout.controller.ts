import { Response } from "express";
import { AuthRequest } from "../../types";
import { asyncHandler } from "../../utils/asyncHandler";
import { sendSuccess } from "../../utils/response";
import * as payoutService from "./payout.service";

export const listMyPayouts = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await payoutService.listMyPayouts(
      req.user!.userId,
      req.query as never,
    );
    sendSuccess(res, data, "Payouts fetched");
  },
);

export const getMyPayout = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await payoutService.getMyPayout(
      req.user!.userId,
      req.params.id as string,
    );
    sendSuccess(res, data, "Payout fetched");
  },
);

export const adminListPayouts = asyncHandler(async (req, res: Response) => {
  const data = await payoutService.adminListPayouts(req.query as never);
  sendSuccess(res, data, "Payouts fetched");
});

export const adminGetPayout = asyncHandler(async (req, res: Response) => {
  const data = await payoutService.adminGetPayout(req.params.id as string);
  sendSuccess(res, data, "Payout fetched");
});

export const adminUpdatePayoutStatus = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await payoutService.adminUpdatePayoutStatus(
      req.user!.userId,
      req.params.id as string,
      req.body,
    );
    sendSuccess(res, data, `Payout ${req.body.status}`);
  },
);

export const adminPayoutStats = asyncHandler(async (_req, res: Response) => {
  const data = await payoutService.adminPayoutStats();
  sendSuccess(res, data, "Payout stats fetched");
});
