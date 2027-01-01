import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { PrismaClient } from "../../src/generated/prisma/client";
import { AuthService, hashPassword } from "../../src/modules/auth/auth.service";
import { AppError } from "../../src/utils/errors";

/** Minimal in-memory stand-in for prisma.user.findUnique. */
function fakePrisma(users: Array<{ id: string; email: string; passwordHash: string; name: string }>) {
  return {
    user: { findUnique: async ({ where }: { where: { email: string } }) => users.find((u) => u.email === where.email) ?? null },
  } as unknown as PrismaClient;
}

const isInvalidCredentials = (err: unknown) =>
  err instanceof AppError && err.code === "INVALID_CREDENTIALS" && err.statusCode === 401;

describe("AuthService.validateCredentials", async () => {
  const user = { id: "u1", email: "admin@fiba.local", passwordHash: await hashPassword("Password123!"), name: "Admin" };
  const service = new AuthService(fakePrisma([user]));

  it("returns the user for the right email + password", async () => {
    const found = await service.validateCredentials("admin@fiba.local", "Password123!");
    assert.equal(found.id, "u1");
  });

  it("throws 401 INVALID_CREDENTIALS for a wrong password", async () => {
    await assert.rejects(service.validateCredentials("admin@fiba.local", "nope-nope"), isInvalidCredentials);
  });

  it("throws the SAME error for an unknown email (no user enumeration)", async () => {
    const wrongPw = await service.validateCredentials("admin@fiba.local", "nope-nope").catch((e: Error) => e.message);
    const noUser = await service.validateCredentials("ghost@fiba.local", "Password123!").catch((e: Error) => e.message);
    assert.equal(noUser, wrongPw);
    await assert.rejects(service.validateCredentials("ghost@fiba.local", "Password123!"), isInvalidCredentials);
  });
});
