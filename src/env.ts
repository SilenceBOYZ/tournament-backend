import "dotenv/config";
import { z } from "zod";

const BooleanEnv = z
  .union([z.boolean(), z.string()])
  .transform((v) => (typeof v === "boolean" ? v : ["1", "true", "yes", "on"].includes(v.trim().toLowerCase())))
  .default(false);

const CsvList = z
  .string()
  .default("")
  .transform((v) => v.split(",").map((s) => s.trim()).filter(Boolean));

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  DOCS_ENABLED: BooleanEnv,

  DATABASE_URL: z.string().min(1).default("file:./dev.db"),

  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(3600),

  CORS_ALLOWED_ORIGINS: CsvList,
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),

  UPLOAD_DIR: z.string().min(1).default("./uploads"),
  UPLOAD_MAX_BYTES: z.coerce.number().int().positive().default(5 * 1024 * 1024),

  REGISTRATION_LINK_BASE_URL: z.string().url().default("http://localhost:4200/register"),
});

export const env = EnvSchema.parse(process.env);
export type Env = typeof env;
