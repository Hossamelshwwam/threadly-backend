import { Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/token";
import { AuthRequest, UserRole } from "../types";
import { AppError } from "./errorHandler";
import { User } from "../models";

export const requireAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
) => {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer "))
      throw new AppError("No token provided", 401);

    const token = header.split(" ")[1];
    const payload = verifyAccessToken(token);

    // Check user still exists and is active
    const user = await User.findById(payload.userId).select("isActive role");
    if (!user || !user.isActive)
      throw new AppError("Account not found or suspended", 401);

    req.user = { userId: payload.userId, role: payload.role };
    next();
  } catch (err) {
    next(err);
  }
};

export const requireRole =
  (...roles: UserRole[]) =>
  (req: AuthRequest, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new AppError("Not authenticated", 401));
    if (!roles.includes(req.user.role)) {
      console.log(roles);
      console.log(req.user);
      return next(new AppError("Forbidden", 403));
    }
    next();
  };

export const requireSeller = [requireAuth, requireRole("seller")];
export const requireAdmin = [requireAuth, requireRole("admin")];
export const requireSellerOrAdmin = [
  requireAuth,
  requireRole("seller", "admin"),
];
