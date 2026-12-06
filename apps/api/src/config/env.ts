import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_TTL: z.string().regex(/^\d+(ms|s|m|h|d|w)$/).default('12h'),
  CORS_ORIGIN: z
    .string()
    .min(1)
    .default('http://localhost:3000,http://127.0.0.1:3000'),
});
