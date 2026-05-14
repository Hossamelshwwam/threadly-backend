import { Response, NextFunction } from "express";
import { AuthRequest } from "../../types";
import { asyncHandler } from "../../utils/asyncHandler";
import { sendSuccess } from "../../utils/response";
import * as authService from "./auth.service";
import { User } from "@/models";

export const register = asyncHandler(async (req, res: Response) => {
  const data = await authService.registerUser(req.body);
  sendSuccess(
    res,
    data,
    "Registration successful. Please check your email to verify your account.",
    201,
  );
});

export const login = asyncHandler(async (req, res: Response) => {
  const data = await authService.loginUser(req.body);
  sendSuccess(res, data, "Login successful");
});

export const verifyEmail = asyncHandler(async (req, res: Response) => {
  await authService.verifyEmail(req.params.token as string);
  sendSuccess(res, null, "Email verified successfully");
});

export const sendVerificationEmail = asyncHandler(
  async (req, res: Response) => {
    await authService.sendVerificationEmailAgain(req.body.email);
    sendSuccess(res, null, "Verification email sent successfully");
  },
);

export const forgotPassword = asyncHandler(async (req, res: Response) => {
  await authService.forgotPassword(req.body.email);
  sendSuccess(res, null, "If that email exists, a reset link has been sent");
});

export const resetPassword = asyncHandler(async (req, res: Response) => {
  await authService.resetPassword(req.body.token, req.body.password);
  sendSuccess(res, null, "Password reset successfully");
});

export const refreshToken = asyncHandler(async (req, res: Response) => {
  const data = await authService.refreshAccessToken(req.body.refreshToken);
  sendSuccess(res, data, "Token refreshed");
});

export const getMe = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await User.findById(req.user?.userId);
  if (!user) return sendSuccess(res, null, "Not found");
  sendSuccess(res, user, "Profile fetched");
});
