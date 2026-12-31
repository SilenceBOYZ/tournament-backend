import type { PrismaClient } from "../../generated/prisma/client";

export class LeagueRepository {
  constructor(private readonly prisma: PrismaClient) {}

  create(data: Parameters<PrismaClient["league"]["create"]>[0]["data"]) {
    return this.prisma.league.create({ data });
  }

  listByOwner(ownerId: string) {
    return this.prisma.league.findMany({ where: { ownerId }, orderBy: { createdAt: "desc" } });
  }

  findOwned(id: string, ownerId: string) {
    return this.prisma.league.findFirst({ where: { id, ownerId } });
  }
}
