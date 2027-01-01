import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { createTestContext } from "../helpers/test-app";

describe("CORS", () => {
  let ctx: Awaited<ReturnType<typeof createTestContext>>;
  before(async () => (ctx = await createTestContext()));
  after(() => ctx.close());

  const preflight = (origin: string) =>
    ctx.app.inject({
      method: "OPTIONS",
      url: "/api/leagues",
      headers: {
        origin,
        "access-control-request-method": "POST",
        "access-control-request-headers": "authorization,content-type",
      },
    });

  for (const origin of ["http://localhost:4200", "http://127.0.0.1:4200"]) {
    it(`allows the Angular dev server ${origin}`, async () => {
      const res = await preflight(origin);
      assert.equal(res.statusCode, 204);
      assert.equal(res.headers["access-control-allow-origin"], origin);
    });
  }

  it("does not allow other origins", async () => {
    const res = await preflight("http://evil.example.com");
    assert.equal(res.headers["access-control-allow-origin"], undefined);
  });
});
