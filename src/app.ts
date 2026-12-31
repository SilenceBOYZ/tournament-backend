import Fastify from "fastify";
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";

import { env } from "./env";
import { authModule } from "./modules/auth";
import { healthModule } from "./modules/health";
import { leagueModule } from "./modules/league";
import { apiReferencePlugin } from "./plugins/api-reference";
import { jwtPlugin } from "./plugins/jwt";
import { prismaPlugin } from "./plugins/prisma";
import { securityPlugin } from "./plugins/security";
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

  await app.register(healthModule);
  await app.register(authModule, { prefix: "/auth" });
  await app.register(leagueModule, { prefix: "/leagues" });
  // Next modules (see docs/structure): team, registration (/register/:token), player, review

  return app;
}
