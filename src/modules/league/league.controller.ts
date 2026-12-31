import type { FastifyPluginAsync } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";

import { apiSuccess } from "../../utils/api-response";
import {
  CreateLeagueBodySchema,
  LeagueEnvelopeSchema,
  LeagueIdParamsSchema,
  LeagueListEnvelopeSchema,
} from "./league.schema";
import { LeagueRepository } from "./league.repository";
import { LeagueService } from "./league.service";

export const leagueController: FastifyPluginAsync = async (instance) => {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const service = new LeagueService(new LeagueRepository(app.prisma));

  // D10: every organizer route requires login. onRequest runs BEFORE body validation → 401, not 400.
  app.addHook("onRequest", app.authenticate);

  app.post(
    "/",
    {
      schema: {
        summary: "Create tournament",
        security: [{ bearerAuth: [] }],
        body: CreateLeagueBodySchema,
        response: { 201: LeagueEnvelopeSchema },
      },
    },
    async (req, reply) => {
      const league = await service.create(req.user.sub, req.body);
      return reply.code(201).send(apiSuccess(league, { statusCode: 201 }));
    },
  );

  app.get(
    "/",
    {
      schema: {
        summary: "List my tournaments",
        security: [{ bearerAuth: [] }],
        response: { 200: LeagueListEnvelopeSchema },
      },
    },
    async (req) => apiSuccess(await service.list(req.user.sub)),
  );

  app.get(
    "/:id",
    {
      schema: {
        summary: "Get one tournament",
        security: [{ bearerAuth: [] }],
        params: LeagueIdParamsSchema,
        response: { 200: LeagueEnvelopeSchema },
      },
    },
    async (req) => apiSuccess({ ...(await service.getOwned(req.params.id, req.user.sub)), warnings: [] }),
  );
};
