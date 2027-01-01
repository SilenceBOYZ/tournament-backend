import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { createTestContext, TEST_PASSWORD } from "../helpers/test-app";

describe("POST /api/auth/login", () => {
  let ctx: Awaited<ReturnType<typeof createTestContext>>;
  before(async () => {
    ctx = await createTestContext();
    await ctx.createUser("admin@fiba.local", TEST_PASSWORD, "Admin");
  });
  after(() => ctx.close());

  const login = (payload: unknown) => ctx.app.inject({ method: "POST", url: "/api/auth/login", payload: payload as object });

  it("returns a JWT + user for valid credentials", async () => {
    const res = await login({ email: "admin@fiba.local", password: TEST_PASSWORD });
    assert.equal(res.statusCode, 200);
    const { data } = res.json();
    assert.equal(data.user.email, "admin@fiba.local");
    assert.equal(data.expiresIn, 3600);
    const payload = ctx.app.jwt.verify<{ sub: string; email: string }>(data.accessToken);
    assert.equal(payload.sub, data.user.id);
  });

  it("does not return the password hash", async () => {
    const res = await login({ email: "admin@fiba.local", password: TEST_PASSWORD });
    assert.ok(!res.body.includes("passwordHash"));
    assert.ok(!res.body.includes("scrypt$"));
  });

  it("treats the email case-insensitively", async () => {
    const res = await login({ email: "ADMIN@FIBA.LOCAL", password: TEST_PASSWORD });
    assert.equal(res.statusCode, 200);
  });

  it("returns 401 INVALID_CREDENTIALS for a wrong password", async () => {
    const res = await login({ email: "admin@fiba.local", password: "wrong-password" });
    assert.equal(res.statusCode, 401);
    assert.equal(res.json().data.code, "INVALID_CREDENTIALS");
  });

  it("returns the same 401 body for an unknown email (no user enumeration)", async () => {
    const wrongPw = await login({ email: "admin@fiba.local", password: "wrong-password" });
    const noUser = await login({ email: "ghost@fiba.local", password: TEST_PASSWORD });
    assert.equal(noUser.statusCode, 401);
    assert.deepEqual(noUser.json(), wrongPw.json());
  });

  it("returns 400 VALIDATION_ERROR with field details for a bad body", async () => {
    const res = await login({ email: "not-an-email", password: "short" });
    assert.equal(res.statusCode, 400);
    const { data } = res.json();
    assert.equal(data.code, "VALIDATION_ERROR");
    const fields = data.details.map((d: { field: string }) => d.field);
    assert.ok(fields.includes("body.email"), fields.join());
    assert.ok(fields.includes("body.password"), fields.join());
  });
});

describe("POST /api/auth/login rate limit", () => {
  let ctx: Awaited<ReturnType<typeof createTestContext>>;
  before(async () => (ctx = await createTestContext()));
  after(() => ctx.close());

  it("allows 10 attempts per minute, then answers 429", async () => {
    const attempt = () =>
      ctx.app.inject({ method: "POST", url: "/api/auth/login", payload: { email: "x@fiba.local", password: "whatever1" } });
    for (let i = 1; i <= 10; i++) assert.equal((await attempt()).statusCode, 401, `attempt ${i}`);
    assert.equal((await attempt()).statusCode, 429);
  });
});
