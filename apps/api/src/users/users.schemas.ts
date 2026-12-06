import { z } from 'zod';

export const userIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, 'User ID must be a positive integer')
  .transform((value) => Number(value))
  .refine((value) => Number.isSafeInteger(value), 'User ID must be a positive integer');

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export interface PaginationQuery {
  page: number;
  limit: number;
}
