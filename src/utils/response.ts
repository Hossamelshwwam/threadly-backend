import { Response } from "express";
import { PaginationMeta } from "../types";

export const sendSuccess = <T>(
  res: Response,
  data: T,
  message = "Success",
  statusCode = 200,
  pagination?: PaginationMeta,
) => {
  res
    .status(statusCode)
    .json({ success: true, message, data, ...(pagination && { pagination }) });
};

export const sendError = (
  res: Response,
  message: string,
  statusCode = 400,
  errors?: unknown,
) => {
  res
    .status(statusCode)
    .json({ success: false, message, ...(errors ? { errors } : {}) });
};
