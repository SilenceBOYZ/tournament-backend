import type { FastifyPluginAsync } from "fastify";

import { authModule } from "./modules/auth";
import { healthModule } from "./modules/health";
import { leagueModule } from "./modules/league";

/**
 * Route table — the ONE place every module is mounted.
 * app.ts registers this plugin under env.API_PREFIX ("/api"), so:
 *
 *   GET  /api/health            public
 *   POST /api/auth/login        public (10 req/min)
 *   POST /api/leagues           organizer (JWT)
 *   GET  /api/leagues           organizer (JWT)
 *   GET  /api/leagues/:id       organizer (JWT)
 *
 * Adding a module: create src/modules/<name>/ (index + controller + service + schema),
 * then add one line below. Each controller defines its own sub-paths.
 */
export const apiRoutes: FastifyPluginAsync = async (app) => {
  await app.register(healthModule);
  await app.register(authModule, { prefix: "/auth" });
  await app.register(leagueModule, { prefix: "/leagues" });

  // Next (BRD 01):
  // await app.register(teamModule, { prefix: "/teams" });               // registration link, review, roster (admin)
  // await app.register(registrationModule, { prefix: "/register" });    // /register/:token (public, 30 req/min)
  // await app.register(playerModule, { prefix: "/players" });           // CCCD stream (admin, audited)
};
