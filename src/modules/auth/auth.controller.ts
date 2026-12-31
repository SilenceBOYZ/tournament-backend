import type { FastifyPluginAsync } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";

import { env } from "../../env";
import { apiSuccess } from "../../utils/api-response";
import { LoginBodySchema, LoginEnvelopeSchema } from "./auth.schema";
import { AuthService } from "./auth.service";

export const authController: FastifyPluginAsync = async (instance) => {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const service = new AuthService(app.prisma);

  app.post(
    "/login",
    {
      config: { rateLimit: { max: 10, timeWindow: "1 minute" } },
      schema: {
        summary: "Organizer login",
        body: LoginBodySchema,
        response: { 200: LoginEnvelopeSchema },
      },
    },
    async (req) => {
      const user = await service.validateCredentials(req.body.email, req.body.password);
      const accessToken = app.jwt.sign({ sub: user.id, email: user.email });
      return apiSuccess({
        accessToken,
        expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
        user: { id: user.id, email: user.email, name: user.name },
      });
    },
  );
};
