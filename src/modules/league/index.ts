import fp from "fastify-plugin";

import { leagueController } from "./league.controller";

export const leagueModule = fp(
  async (app) => {
    app.addHook("onRoute", (routeOptions) => {
      type SwaggerSchema = { tags?: string[] };
      const schema = (routeOptions.schema ??= {}) as SwaggerSchema;
      schema.tags ??= ["Leagues"];
    });
    await app.register(leagueController);
  },
  { name: "league-module", encapsulate: true },
);
