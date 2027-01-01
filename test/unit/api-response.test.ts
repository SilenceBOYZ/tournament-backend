import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { z } from "zod";

import { apiFailure, apiFailureSchema, apiSuccess, apiSuccessSchema } from "../../src/utils/api-response";

describe("utils/api-response", () => {
  it("apiSuccess wraps data with statusCode 200, success 1 and empty meta", () => {
    assert.deepEqual(apiSuccess({ id: 1 }), { statusCode: 200, success: 1, meta: {}, data: { id: 1 } });
  });

  it("apiSuccess honours a custom statusCode and meta", () => {
    const res = apiSuccess([], { statusCode: 201, meta: { total: 0 } });
    assert.equal(res.statusCode, 201);
    assert.deepEqual(res.meta, { total: 0 });
  });

  it("apiFailure sets success 0 and the given statusCode", () => {
    assert.deepEqual(apiFailure({ code: "X", message: "m" }, { statusCode: 404 }), {
      statusCode: 404,
      success: 0,
      meta: {},
      data: { code: "X", message: "m" },
    });
  });

  it("apiSuccessSchema accepts an apiSuccess envelope and rejects a failure", () => {
    const schema = apiSuccessSchema(z.object({ id: z.number() }));
    assert.equal(schema.safeParse(apiSuccess({ id: 1 })).success, true);
    assert.equal(schema.safeParse(apiFailure({ id: 1 }, { statusCode: 400 })).success, false);
  });

  it("apiFailureSchema accepts an apiFailure envelope", () => {
    const schema = apiFailureSchema(z.object({ code: z.string() }));
    assert.equal(schema.safeParse(apiFailure({ code: "E" }, { statusCode: 500 })).success, true);
  });
});
