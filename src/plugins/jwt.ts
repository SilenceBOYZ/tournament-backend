import jwt from "@fastify/jwt";
import type { FastifyReply, FastifyRequest } from "fastify";
import fp from "fastify-plugin";

import { env } from "../env";
import { AppError } from "../utils/errors";

export type AccessTokenPayload = { sub: string; email: string };

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: AccessTokenPayload;
    user: AccessTokenPayload;
  }
}

declare module "fastify" {
  interface FastifyInstance {
    /** preHandler for every organizer route (D10: login required). */
    authenticate: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

export const jwtPlugin = fp(
  async (app) => {
    await app.register(jwt, {
      secret: env.JWT_ACCESS_SECRET,
      sign: { expiresIn: env.ACCESS_TOKEN_TTL_SECONDS },
    });

    app.decorate("authenticate", async (req: FastifyRequest) => {
      try {
        await req.jwtVerify();
      } catch {
        throw new AppError("UNAUTHORIZED", "Authentication required", 401);
      }
    });
  },
  { name: "jwt" },
);
