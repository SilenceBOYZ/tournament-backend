import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { hashPassword, verifyPassword } from "../../src/modules/auth/auth.service";

describe("password hashing (scrypt)", () => {
  it("produces scrypt$<salt>$<hash> and never stores the plain password", async () => {
    const stored = await hashPassword("ChangeMe123!");
    assert.match(stored, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    assert.ok(!stored.includes("ChangeMe123!"));
  });

  it("uses a random salt: same password -> different hashes", async () => {
    assert.notEqual(await hashPassword("same"), await hashPassword("same"));
  });

  it("verifies the correct password", async () => {
    assert.equal(await verifyPassword("ChangeMe123!", await hashPassword("ChangeMe123!")), true);
  });

  it("rejects a wrong password", async () => {
    assert.equal(await verifyPassword("wrong-password", await hashPassword("ChangeMe123!")), false);
  });

  it("rejects malformed stored values instead of throwing", async () => {
    for (const bad of ["", "plain-text", "bcrypt$aa$bb", "scrypt$", "scrypt$abcd$"]) {
      assert.equal(await verifyPassword("x", bad), false, bad);
    }
  });

  it("rejects a stored value whose hash part is not valid hex (must not accept any password)", async () => {
    assert.equal(await verifyPassword("anything", "scrypt$abcd$zz"), false);
  });
});
