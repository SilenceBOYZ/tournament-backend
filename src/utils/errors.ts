import type { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import { hasZodFastifySchemaValidationErrors } from "fastify-type-provider-zod";

import { apiFailure } from "./api-response";

export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode = 400,
  ) {
    super(message);
  }
}

const plugin: FastifyPluginAsync = async (app) => {
  app.setNotFoundHandler((_req, reply) =>
    reply.code(404).send(apiFailure({ code: "NOT_FOUND", message: "Route not found" }, { statusCode: 404 })),
  );

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof AppError) {
      return reply
        .code(err.statusCode)
        .send(apiFailure({ code: err.code, message: err.message }, { statusCode: err.statusCode }));
    }

    if (hasZodFastifySchemaValidationErrors(err)) {
      const details = err.validation.map((issue) => ({
        field: `${err.validationContext ?? "request"}${issue.instancePath.replace(/\//g, ".")}`,
        message: issue.message ?? "Invalid",
      }));
      return reply.code(400).send(
        apiFailure(
          { code: "VALIDATION_ERROR", message: "Invalid request", details },
          { statusCode: 400 },
        ),
      );
    }

    const statusCode = (err as { statusCode?: number }).statusCode ?? 500;
    if (statusCode >= 500) req.log.error({ err }, "unhandled error");
    return reply.code(statusCode).send(
      apiFailure(
        {
          code: statusCode >= 500 ? "INTERNAL_ERROR" : ((err as { code?: string }).code ?? "ERROR"),
          message: statusCode >= 500 ? "Internal server error" : (err as Error).message,
        },
        { statusCode },
      ),
    );
  });
};

export const errorHandlerPlugin = fp(plugin, { name: "error-handler" });
