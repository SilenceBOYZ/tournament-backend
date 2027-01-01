import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { createTestContext, leagueBody } from "../helpers/test-app";

describe("/api/leagues", () => {
  let ctx: Awaited<ReturnType<typeof createTestContext>>;
  let alice: string; // token
  let bob: string; // token

  before(async () => {
    ctx = await createTestContext();
    await ctx.createUser("alice@fiba.local");
    await ctx.createUser("bob@fiba.local");
    alice = await ctx.login("alice@fiba.local");
    bob = await ctx.login("bob@fiba.local");
  });
  after(() => ctx.close());

  const create = (token: string | null, body: object) =>
    ctx.app.inject({
      method: "POST",
      url: "/api/leagues",
      payload: body,
      headers: token ? { authorization: `Bearer ${token}` } : {},
    });
  const get = (token: string, url: string) =>
    ctx.app.inject({ method: "GET", url, headers: { authorization: `Bearer ${token}` } });

  describe("auth (D10: organizer login required)", () => {
    it("401 without a token", async () => {
      const res = await create(null, leagueBody());
      assert.equal(res.statusCode, 401);
      assert.equal(res.json().data.code, "UNAUTHORIZED");
    });

    it("401 (not 400) without a token even when the body is invalid — auth runs before validation", async () => {
      assert.equal((await create(null, {})).statusCode, 401);
    });

    it("401 with a forged token", async () => {
      assert.equal((await create("not.a.jwt", leagueBody())).statusCode, 401);
    });

    it("401 on GET routes too", async () => {
      assert.equal((await ctx.app.inject({ method: "GET", url: "/api/leagues" })).statusCode, 401);
    });
  });

  describe("POST /api/leagues", () => {
    it("201 creates the league and returns it in the envelope", async () => {
      const res = await create(alice, leagueBody({ name: "Alice Cup", teamCount: 8 }));
      assert.equal(res.statusCode, 201);
      const body = res.json();
      assert.equal(body.success, 1);
      assert.equal(body.statusCode, 201);
      assert.equal(body.data.name, "Alice Cup");
      assert.equal(body.data.gameFormat, "FIVE_X_FIVE");
      assert.equal(body.data.startDate, "2027-02-01T00:00:00.000Z");
      assert.deepEqual(body.data.warnings, []);
    });

    it("persists the league in the database under the logged-in owner", async () => {
      const res = await create(alice, leagueBody({ name: "Persisted Cup" }));
      const row = await ctx.app.prisma.league.findUnique({ where: { id: res.json().data.id }, include: { owner: true } });
      assert.equal(row?.owner.email, "alice@fiba.local");
    });

    it("adds KNOCKOUT_BYE_WARNING for a 6-team knockout", async () => {
      const res = await create(alice, leagueBody({ teamCount: 6 }));
      assert.equal(res.statusCode, 201);
      assert.deepEqual(res.json().data.warnings, ["KNOCKOUT_BYE_WARNING"]);
    });

    it("does not leak ownerId / updatedAt (response schema strips them)", async () => {
      const res = await create(alice, leagueBody());
      assert.equal("ownerId" in res.json().data, false);
      assert.equal("updatedAt" in res.json().data, false);
    });

    it("400 VALIDATION_ERROR with a detail per broken rule", async () => {
      const res = await create(alice, leagueBody({ teamCount: 40, startDate: "2027-02-10", endDate: "2027-02-01" }));
      assert.equal(res.statusCode, 400);
      const { data } = res.json();
      assert.equal(data.code, "VALIDATION_ERROR");
      const fields = data.details.map((d: { field: string }) => d.field);
      assert.ok(fields.includes("body.teamCount"), fields.join());
    });

    it("400 for 3x3 (D1)", async () => {
      assert.equal((await create(alice, leagueBody({ gameFormat: "THREE_X_THREE" }))).statusCode, 400);
    });
  });

  describe("GET /api/leagues", () => {
    it("lists only the caller's leagues, newest first", async () => {
      await create(bob, leagueBody({ name: "Bob Old" }));
      await new Promise((r) => setTimeout(r, 5));
      await create(bob, leagueBody({ name: "Bob New" }));

      const res = await get(bob, "/api/leagues");
      assert.equal(res.statusCode, 200);
      const names = res.json().data.map((l: { name: string }) => l.name);
      assert.deepEqual(names, ["Bob New", "Bob Old"]);
    });
  });

  describe("GET /api/leagues/:id", () => {
    it("200 for the owner", async () => {
      const id = (await create(alice, leagueBody({ name: "Mine" }))).json().data.id;
      const res = await get(alice, `/api/leagues/${id}`);
      assert.equal(res.statusCode, 200);
      assert.equal(res.json().data.name, "Mine");
    });

    it("404 LEAGUE_NOT_FOUND for another organizer's league", async () => {
      const id = (await create(alice, leagueBody())).json().data.id;
      const res = await get(bob, `/api/leagues/${id}`);
      assert.equal(res.statusCode, 404);
      assert.equal(res.json().data.code, "LEAGUE_NOT_FOUND");
    });

    it("404 LEAGUE_NOT_FOUND for an unknown id", async () => {
      assert.equal((await get(alice, "/api/leagues/does-not-exist")).statusCode, 404);
    });
  });
});
