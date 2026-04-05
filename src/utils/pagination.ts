import { PaginationMeta } from "../types";

export const getPagination = (page = 1, limit = 20) => {
  const safePage = Math.max(1, Number(page));
  const safeLimit = Math.min(100, Math.max(1, Number(limit)));
  return { skip: (safePage - 1) * safeLimit, limit: safeLimit, page: safePage };
};

export const buildPaginationMeta = (
  total: number,
  page: number,
  limit: number,
): PaginationMeta => ({
  total,
  page,
  limit,
  pages: Math.ceil(total / limit),
});
