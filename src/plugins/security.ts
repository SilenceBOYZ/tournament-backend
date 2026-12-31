import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import fp from "fastify-plugin";

import { env } from "../env";

export const securityPlugin = fp(
  async (app) => {
    await app.register(helmet);
    await app.register(cors, {
      origin: env.CORS_ALLOWED_ORIGINS.length > 0 ? env.CORS_ALLOWED_ORIGINS : true,
      credentials: true,
    });
    // Global default; token endpoints override per-route to 30 req/min/IP (BRD §5).
    await app.register(rateLimit, { global: true, max: 300, timeWindow: "1 minute" });
  },
  { name: "security" },
);
