import type { FastifyPluginAsync } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";

import { apiSuccess, apiSuccessSchema } from "../../utils/api-response";

export const healthController: FastifyPluginAsync = async (instance) => {
  const app = instance.withTypeProvider<ZodTypeProvider>();

  app.get(
    "/health",
    {
      config: { rateLimit: false },
      schema: {
        summary: "Liveness + database check",
        response: { 200: apiSuccessSchema(z.object({ status: z.literal("ok"), db: z.enum(["up", "down"]) })) },
      },
    },
    async () => {
      const db = await app.prisma.$queryRaw`SELECT 1`.then(
        () => "up" as const,
        () => "down" as const,
      );
      return apiSuccess({ status: "ok" as const, db });
    },
  );
};
