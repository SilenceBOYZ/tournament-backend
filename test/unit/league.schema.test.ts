import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { CreateLeagueBodySchema } from "../../src/modules/league/league.schema";

const valid = {
  name: "Hanoi Cup",
  competitionType: "KNOCKOUT",
  teamCount: 8,
  startDate: "2027-02-01",
  endDate: "2027-02-10",
};

/** Returns the issue paths (e.g. ["teamCount"]) of a failed parse, or [] when valid. */
function errorPaths(body: Record<string, unknown>): string[] {
  const res = CreateLeagueBodySchema.safeParse(body);
  return res.success ? [] : res.error.issues.map((i) => i.path.join("."));
}

describe("CreateLeagueBodySchema (Step 1 — AC1.x)", () => {
  it("accepts a minimal valid body and defaults gameFormat to FIVE_X_FIVE", () => {
    const parsed = CreateLeagueBodySchema.parse(valid);
    assert.equal(parsed.gameFormat, "FIVE_X_FIVE");
  });

  it("coerces ISO strings to Date objects", () => {
    const parsed = CreateLeagueBodySchema.parse(valid);
    assert.ok(parsed.startDate instanceof Date);
    assert.equal(parsed.startDate.toISOString(), "2027-02-01T00:00:00.000Z");
  });

  it("trims the name and rejects a blank one", () => {
    assert.equal(CreateLeagueBodySchema.parse({ ...valid, name: "  Cup  " }).name, "Cup");
    assert.deepEqual(errorPaths({ ...valid, name: "   " }), ["name"]);
  });

  it("rejects a name longer than 100 characters", () => {
    assert.deepEqual(errorPaths({ ...valid, name: "x".repeat(101) }), ["name"]);
  });

  describe("teamCount: 2–32", () => {
    for (const ok of [2, 3, 16, 32]) it(`accepts ${ok}`, () => assert.deepEqual(errorPaths({ ...valid, teamCount: ok }), []));
    for (const bad of [0, 1, 33, 2.5]) it(`rejects ${bad}`, () => assert.deepEqual(errorPaths({ ...valid, teamCount: bad }), ["teamCount"]));
  });

  it("only allows KNOCKOUT or LEAGUE (Swiss/Friendly dropped — D2/D3)", () => {
    assert.deepEqual(errorPaths({ ...valid, competitionType: "LEAGUE" }), []);
    assert.deepEqual(errorPaths({ ...valid, competitionType: "SWISS" }), ["competitionType"]);
  });

  it("rejects 3x3 in this release (D1)", () => {
    assert.deepEqual(errorPaths({ ...valid, gameFormat: "THREE_X_THREE" }), ["gameFormat"]);
  });

  describe("age range", () => {
    it("is optional", () => assert.deepEqual(errorPaths(valid), []));
    it("accepts ageMax == ageMin", () => assert.deepEqual(errorPaths({ ...valid, ageMin: 18, ageMax: 18 }), []));
    it("rejects ageMax < ageMin", () => assert.deepEqual(errorPaths({ ...valid, ageMin: 20, ageMax: 18 }), ["ageMax"]));
    it("rejects ages outside 0–99", () => assert.deepEqual(errorPaths({ ...valid, ageMin: -1, ageMax: 100 }), ["ageMin", "ageMax"]));
  });

  describe("dates", () => {
    it("accepts a one-day tournament (end == start)", () =>
      assert.deepEqual(errorPaths({ ...valid, endDate: valid.startDate }), []));
    it("rejects endDate before startDate", () =>
      assert.deepEqual(errorPaths({ ...valid, startDate: "2027-02-10", endDate: "2027-02-01" }), ["endDate"]));
    it("rejects an unparseable date", () => assert.deepEqual(errorPaths({ ...valid, startDate: "not-a-date" }), ["startDate"]));
  });

  it("rejects an invalid logoUrl", () => {
    assert.deepEqual(errorPaths({ ...valid, logoUrl: "not a url" }), ["logoUrl"]);
    assert.deepEqual(errorPaths({ ...valid, logoUrl: "https://cdn.example.com/logo.png" }), []);
  });

  it("reports every missing required field", () => {
    assert.deepEqual(errorPaths({}).sort(), ["competitionType", "endDate", "name", "startDate", "teamCount"]);
  });
});
