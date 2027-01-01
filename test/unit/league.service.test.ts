import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { LeagueRepository } from "../../src/modules/league/league.repository";
import { CreateLeagueBodySchema } from "../../src/modules/league/league.schema";
import { LeagueService } from "../../src/modules/league/league.service";
import { AppError } from "../../src/utils/errors";

/** In-memory repository: records what the service sends to the DB layer. */
function fakeRepo() {
  const rows: Array<Record<string, unknown>> = [];
  const repo = {
    create: async (data: Record<string, unknown>) => {
      const row = { id: `l${rows.length + 1}`, createdAt: new Date(), ...data };
      rows.push(row);
      return row;
    },
    listByOwner: async (ownerId: string) => rows.filter((r) => r.ownerId === ownerId),
    findOwned: async (id: string, ownerId: string) => rows.find((r) => r.id === id && r.ownerId === ownerId) ?? null,
  };
  return { rows, repo: repo as unknown as LeagueRepository };
}

const input = (overrides: Record<string, unknown> = {}) =>
  CreateLeagueBodySchema.parse({
    name: "Hanoi Cup",
    competitionType: "KNOCKOUT",
    teamCount: 8,
    startDate: "2027-02-01",
    endDate: "2027-02-10",
    ...overrides,
  });

describe("LeagueService", () => {
  describe("create", () => {
    it("stores the league under the owner and maps missing optionals to null", async () => {
      const { rows, repo } = fakeRepo();
      await new LeagueService(repo).create("owner-1", input());
      assert.equal(rows.length, 1);
      assert.equal(rows[0]!.ownerId, "owner-1");
      assert.equal(rows[0]!.ageMin, null);
      assert.equal(rows[0]!.ageMax, null);
      assert.equal(rows[0]!.logoUrl, null);
    });

    for (const n of [3, 5, 6, 12, 31]) {
      it(`warns KNOCKOUT_BYE_WARNING for a ${n}-team knockout (non power of 2)`, async () => {
        const league = await new LeagueService(fakeRepo().repo).create("o", input({ teamCount: n }));
        assert.deepEqual(league.warnings, ["KNOCKOUT_BYE_WARNING"]);
      });
    }

    for (const n of [2, 4, 8, 16, 32]) {
      it(`does not warn for a ${n}-team knockout (power of 2)`, async () => {
        const league = await new LeagueService(fakeRepo().repo).create("o", input({ teamCount: n }));
        assert.deepEqual(league.warnings, []);
      });
    }

    it("never warns for a LEAGUE (round-robin uses a BYE slot instead)", async () => {
      const league = await new LeagueService(fakeRepo().repo).create("o", input({ competitionType: "LEAGUE", teamCount: 5 }));
      assert.deepEqual(league.warnings, []);
    });
  });

  describe("list / getOwned", () => {
    it("lists only the owner's leagues", async () => {
      const { repo } = fakeRepo();
      const service = new LeagueService(repo);
      await service.create("alice", input({ name: "A" }));
      await service.create("bob", input({ name: "B" }));
      const mine = await service.list("alice");
      assert.deepEqual(mine.map((l) => l.name), ["A"]);
    });

    it("returns an owned league by id", async () => {
      const { repo } = fakeRepo();
      const service = new LeagueService(repo);
      const created = await service.create("alice", input());
      assert.equal((await service.getOwned(created.id, "alice")).id, created.id);
    });

    it("throws 404 LEAGUE_NOT_FOUND for someone else's league (no existence leak)", async () => {
      const { repo } = fakeRepo();
      const service = new LeagueService(repo);
      const created = await service.create("alice", input());
      await assert.rejects(
        service.getOwned(created.id, "bob"),
        (e: unknown) => e instanceof AppError && e.code === "LEAGUE_NOT_FOUND" && e.statusCode === 404,
      );
    });
  });
});
