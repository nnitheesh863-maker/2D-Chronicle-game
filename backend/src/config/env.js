import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  MONGODB_URI: z.string().trim().optional().default(""),
  MONGODB_DB_NAME: z.string().trim().min(1).default("chronicle_commutator"),
  JWT_SECRET: z
    .string()
    .min(16)
    .default("chronicle-dev-secret-change-in-production-1665"),
  CLIENT_ORIGIN: z
    .string()
    .default("http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const allowedOrigins = parsed.data.CLIENT_ORIGIN.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = {
  ...parsed.data,
  allowedOrigins,
};
