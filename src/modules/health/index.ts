import fp from "fastify-plugin";

import { healthController } from "./health.controller";

export const healthModule = fp(
  async (app) => {
    app.addHook("onRoute", (routeOptions) => {
      type SwaggerSchema = { tags?: string[] };
      const schema = (routeOptions.schema ??= {}) as SwaggerSchema;
      schema.tags ??= ["System"];
    });
    await app.register(healthController);
  },
  { name: "health-module", encapsulate: true },
);
