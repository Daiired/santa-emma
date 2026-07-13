import { z } from "zod";

const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20)
});

export function getPagination(query: unknown) {
  const pagination = paginationSchema.parse(query);

  return {
    page: pagination.page,
    limit: pagination.limit,
    skip: (pagination.page - 1) * pagination.limit
  };
}

export function buildPaginatedResponse<T>(
  data: T[],
  totalItems: number,
  page: number,
  limit: number
) {
  return {
    data,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit)
    }
  };
}
