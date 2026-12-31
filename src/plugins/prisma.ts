import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import fp from "fastify-plugin";

import { env } from "../env";
import { PrismaClient } from "../generated/prisma/client";

declare module "fastify" {
  interface FastifyInstance {
    prisma: PrismaClient;
  }
}

export const prismaPlugin = fp(
  async (app) => {
    const adapter = new PrismaBetterSqlite3({ url: env.DATABASE_URL });
    const prisma = new PrismaClient({ adapter });
    await prisma.$connect();
    app.decorate("prisma", prisma);
    app.addHook("onClose", async () => {
      await prisma.$disconnect();
    });
  },
  { name: "prisma" },
);
