import fp from "fastify-plugin";

import { authController } from "./auth.controller";

export const authModule = fp(
  async (app) => {
    app.addHook("onRoute", (routeOptions) => {
      type SwaggerSchema = { tags?: string[] };
      const schema = (routeOptions.schema ??= {}) as SwaggerSchema;
      schema.tags ??= ["Auth"];
    });
    await app.register(authController);
  },
  { name: "auth-module", encapsulate: true },
);
