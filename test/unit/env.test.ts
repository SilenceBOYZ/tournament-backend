import assert from "node:assert/strict";
import { describe, it } from "node:test";

// env.ts parses process.env at import time -> give it a valid secret first.
process.env.JWT_ACCESS_SECRET ??= "test-secret-that-is-at-least-32-characters-long";

const SECRET = "x".repeat(32);

describe("env schema", () => {
  const { EnvSchema } = require("../../src/env") as typeof import("../../src/env");

  it("applies safe defaults", () => {
    const env = EnvSchema.parse({ JWT_ACCESS_SECRET: SECRET });
    assert.equal(env.PORT, 3000);
    assert.equal(env.API_PREFIX, "/api");
    assert.equal(env.DOCS_ENABLED, false);
    assert.equal(env.ACCESS_TOKEN_TTL_SECONDS, 3600);
  });

  it("defaults CORS to the Angular dev server, never to 'allow any'", () => {
    const env = EnvSchema.parse({ JWT_ACCESS_SECRET: SECRET });
    assert.deepEqual(env.CORS_ALLOWED_ORIGINS, ["http://localhost:4200", "http://127.0.0.1:4200"]);
  });

  it("splits and trims a comma-separated CORS list", () => {
    const env = EnvSchema.parse({ JWT_ACCESS_SECRET: SECRET, CORS_ALLOWED_ORIGINS: " https://a.com , https://b.com ,," });
    assert.deepEqual(env.CORS_ALLOWED_ORIGINS, ["https://a.com", "https://b.com"]);
  });

  it("rejects a JWT secret shorter than 32 characters", () => {
    assert.equal(EnvSchema.safeParse({ JWT_ACCESS_SECRET: "short" }).success, false);
  });

  it("rejects an API_PREFIX that does not start with /", () => {
    assert.equal(EnvSchema.safeParse({ JWT_ACCESS_SECRET: SECRET, API_PREFIX: "api" }).success, false);
  });

  it("parses boolean-ish strings for DOCS_ENABLED", () => {
    for (const v of ["true", "1", "yes", "ON"]) {
      assert.equal(EnvSchema.parse({ JWT_ACCESS_SECRET: SECRET, DOCS_ENABLED: v }).DOCS_ENABLED, true, v);
    }
    assert.equal(EnvSchema.parse({ JWT_ACCESS_SECRET: SECRET, DOCS_ENABLED: "false" }).DOCS_ENABLED, false);
  });
});
