import Fastify from "fastify";
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";

import { env } from "./env";
import { apiReferencePlugin } from "./plugins/api-reference";
import { jwtPlugin } from "./plugins/jwt";
import { prismaPlugin } from "./plugins/prisma";
import { securityPlugin } from "./plugins/security";
import { apiRoutes } from "./routes";
import { errorHandlerPlugin } from "./utils/errors";

export async function buildApp() {
  const app = Fastify({
    trustProxy: env.TRUST_PROXY_HOPS > 0 ? (_addr: string, hop: number) => hop < env.TRUST_PROXY_HOPS : false,
    logger: { level: env.LOG_LEVEL },
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  // The swagger plugin must be registered before the routes it documents.
  if (env.DOCS_ENABLED) await app.register(apiReferencePlugin);

  await app.register(errorHandlerPlugin);
  await app.register(securityPlugin);
  await app.register(prismaPlugin);
  await app.register(jwtPlugin);

  // All API routes live in ./routes.ts, mounted under /api (matches the front-end environment.apiUrl).
  await app.register(apiRoutes, { prefix: env.API_PREFIX });

  return app;
}
