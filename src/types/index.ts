import { Request } from "express";
import { Types } from "mongoose";

// ── Auth ──────────────────────────────────────────────────────────────────────
export type UserRole = "buyer" | "seller" | "admin";

export interface JwtPayload {
  userId: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    role: UserRole;
  };
}

// ── API Responses ─────────────────────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  pagination?: PaginationMeta;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

// ── Query helpers ─────────────────────────────────────────────────────────────
export interface PaginationQuery {
  page?: number;
  limit?: number;
}

// ── Mongoose helpers ──────────────────────────────────────────────────────────
export type MongoId = Types.ObjectId | string;
