/**
 * Integration-test harness: every test file gets its OWN throw-away SQLite database
 * (temp folder), so tests never touch dev.db and can run in parallel.
 *
 * Usage:
 *   const ctx = await createTestContext();
 *   after(() => ctx.close());
 *   const res = await ctx.app.inject({ method: "GET", url: "/api/health" });
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

export const TEST_PASSWORD = "Password123!";

/**
 * src/env.ts parses process.env ONCE per process, so the database is created once per
 * test process (= per test file) and shared by every context in that file. Each context
 * still gets a fresh Fastify app (fresh rate-limit counters, fresh plugins).
 */
let dbDir: string | undefined;

function prepareDatabaseOnce() {
  if (dbDir) return;
  dbDir = mkdtempSync(path.join(tmpdir(), "fiba-test-"));
  const dbUrl = `file:${path.join(dbDir, "test.db").replace(/\\/g, "/")}`;

  // Must be set BEFORE src/env.ts is imported.
  Object.assign(process.env, {
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
    DOCS_ENABLED: "false",
    API_PREFIX: "/api",
    DATABASE_URL: dbUrl,
    JWT_ACCESS_SECRET: "test-secret-that-is-at-least-32-characters-long",
    CORS_ALLOWED_ORIGINS: "http://localhost:4200,http://127.0.0.1:4200",
  });

  // Create the schema in the temp DB (prisma.config.ts reads DATABASE_URL from env).
  const prismaCli = require.resolve("prisma/build/index.js");
  execFileSync(process.execPath, [prismaCli, "db", "push"], {
    cwd: path.resolve(__dirname, "../.."),
    env: process.env,
    stdio: "pipe",
  });

  const dir = dbDir;
  process.on("exit", () => rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
}

export async function createTestContext() {
  prepareDatabaseOnce();

  // require (not a static import) so the env above is set before src/env.ts is loaded.
  const { buildApp } = require("../../src/app") as typeof import("../../src/app");
  const { hashPassword } = require("../../src/modules/auth/auth.service") as typeof import("../../src/modules/auth/auth.service");
  const app = await buildApp();
  await app.ready();

  /** Insert an organizer account directly in the DB. */
  async function createUser(email: string, password = TEST_PASSWORD, name = "Organizer") {
    return app.prisma.user.create({ data: { email, passwordHash: await hashPassword(password), name } });
  }

  /** Log in through the real endpoint and return the Bearer token. */
  async function login(email: string, password = TEST_PASSWORD): Promise<string> {
    const res = await app.inject({ method: "POST", url: "/api/auth/login", payload: { email, password } });
    if (res.statusCode !== 200) throw new Error(`login failed: ${res.statusCode} ${res.body}`);
    return res.json().data.accessToken as string;
  }

  async function close() {
    await app.close(); // the temp DB folder is removed when the test process exits
  }

  return { app, createUser, login, close };
}

/** A valid create-league body; override single fields per test. */
export function leagueBody(overrides: Record<string, unknown> = {}) {
  return {
    name: "Hanoi Cup",
    competitionType: "KNOCKOUT",
    teamCount: 8,
    ageMin: 18,
    ageMax: 35,
    startDate: "2027-02-01",
    endDate: "2027-02-10",
    ...overrides,
  };
}
