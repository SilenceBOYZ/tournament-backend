import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { createTestContext } from "../helpers/test-app";

describe("GET /api/health + routing", () => {
  let ctx: Awaited<ReturnType<typeof createTestContext>>;
  before(async () => (ctx = await createTestContext()));
  after(() => ctx.close());

  it("returns 200 with db up, no token needed", async () => {
    const res = await ctx.app.inject({ method: "GET", url: "/api/health" });
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.json(), { statusCode: 200, success: 1, meta: {}, data: { status: "ok", db: "up" } });
  });

  it("does not serve routes without the /api prefix", async () => {
    const res = await ctx.app.inject({ method: "GET", url: "/health" });
    assert.equal(res.statusCode, 404);
  });

  it("returns the 404 envelope for unknown routes", async () => {
    const res = await ctx.app.inject({ method: "GET", url: "/api/nope" });
    assert.equal(res.statusCode, 404);
    assert.deepEqual(res.json(), { statusCode: 404, success: 0, meta: {}, data: { code: "NOT_FOUND", message: "Route not found" } });
  });

  it("sends security headers (helmet)", async () => {
    const res = await ctx.app.inject({ method: "GET", url: "/api/health" });
    assert.equal(res.headers["x-content-type-options"], "nosniff");
  });
});
