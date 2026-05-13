import { Response } from "express";
import { AuthRequest } from "../../types";
import { asyncHandler } from "../../utils/asyncHandler";
import { sendSuccess } from "../../utils/response";
import * as userService from "./user.service";

export const getMyProfile = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await userService.getMyProfile(req.user!.userId);
    sendSuccess(res, data, "Profile fetched");
  },
);

export const updateMyProfile = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await userService.updateMyProfile(req.user!.userId, req.body);
    sendSuccess(res, data, "Profile updated");
  },
);

export const changePassword = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    await userService.changePassword(req.user!.userId, req.body);
    sendSuccess(res, null, "Password changed successfully");
  },
);

export const listAddresses = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await userService.listAddresses(req.user!.userId);
    sendSuccess(res, data, "Addresses fetched");
  },
);

export const addAddress = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await userService.addAddress(req.user!.userId, req.body);
    sendSuccess(res, data, "Address added", 201);
  },
);

export const updateAddress = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await userService.updateAddress(
      req.user!.userId,
      req.params.id as string,
      req.body,
    );
    sendSuccess(res, data, "Address updated");
  },
);

export const deleteAddress = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await userService.deleteAddress(
      req.user!.userId,
      req.params.id as string,
    );
    sendSuccess(res, data, "Address deleted");
  },
);

export const setDefaultAddress = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const data = await userService.setDefaultAddress(
      req.user!.userId,
      req.params.id as string,
    );
    sendSuccess(res, data, "Default address updated");
  },
);

export const adminListUsers = asyncHandler(async (req, res: Response) => {
  const data = await userService.adminListUsers(req.query as never);
  sendSuccess(res, data.users, "Users fetched", 200, data.pagination);
});

export const adminGetUser = asyncHandler(async (req, res: Response) => {
  const data = await userService.adminGetUser(req.params.id as string);
  sendSuccess(res, data, "User fetched");
});

export const adminUpdateUser = asyncHandler(async (req, res: Response) => {
  const data = await userService.adminUpdateUser(
    req.params.id as string,
    req.body,
  );
  sendSuccess(
    res,
    data,
    `User ${req.body.isActive ? "reactivated" : "suspended"}`,
  );
});
