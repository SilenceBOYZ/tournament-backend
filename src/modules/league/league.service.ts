import type { z } from "zod";

import { AppError } from "../../utils/errors";
import type { LeagueRepository } from "./league.repository";
import type { CreateLeagueBodySchema } from "./league.schema";

type CreateInput = z.infer<typeof CreateLeagueBodySchema>;

const isPowerOfTwo = (n: number) => (n & (n - 1)) === 0;

export class LeagueService {
  constructor(private readonly repo: LeagueRepository) {}

  async create(ownerId: string, input: CreateInput) {
    const league = await this.repo.create({
      ownerId,
      name: input.name,
      gameFormat: input.gameFormat,
      competitionType: input.competitionType,
      teamCount: input.teamCount,
      ageMin: input.ageMin ?? null,
      ageMax: input.ageMax ?? null,
      startDate: input.startDate,
      endDate: input.endDate,
      logoUrl: input.logoUrl ?? null,
    });
    const warnings: string[] = [];
    if (input.competitionType === "KNOCKOUT" && !isPowerOfTwo(input.teamCount))
      warnings.push("KNOCKOUT_BYE_WARNING");
    return { ...league, warnings };
  }

  list(ownerId: string) {
    return this.repo.listByOwner(ownerId);
  }

  async getOwned(id: string, ownerId: string) {
    const league = await this.repo.findOwned(id, ownerId);
    if (!league) throw new AppError("LEAGUE_NOT_FOUND", "Tournament not found", 404);
    return league;
  }
}
