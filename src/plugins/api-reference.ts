import swagger from "@fastify/swagger";
import fp from "fastify-plugin";
import { jsonSchemaTransform, jsonSchemaTransformObject } from "fastify-type-provider-zod";

export const apiReferencePlugin = fp(
  async (app) => {
    await app.register(swagger, {
      transform: jsonSchemaTransform,
      transformObject: jsonSchemaTransformObject,
      openapi: {
        openapi: "3.1.0",
        info: { title: "FIBA Tournament API", version: "0.1.0" },
        tags: [
          { name: "System", description: "Health checks" },
          { name: "Auth", description: "Organizer login (JWT)" },
          { name: "Leagues", description: "Create / manage tournaments (organizer)" },
        ],
        components: {
          securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
        },
      },
    });
    // Scalar is ESM-only; this project compiles to CommonJS, so load it with a dynamic import.
    const { default: scalar } = await import("@scalar/fastify-api-reference");
    await app.register(scalar, { routePrefix: "/docs" });
  },
  { name: "api-reference" },
);
