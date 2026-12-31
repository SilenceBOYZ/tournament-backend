import { z } from "zod";

import { apiSuccessSchema } from "../../utils/api-response";

const GameFormat = z.enum(["FIVE_X_FIVE", "THREE_X_THREE"]);
const CompetitionType = z.enum(["KNOCKOUT", "LEAGUE"]);

/** Step 1 — Create Tournament (AC1.x). Team count 2–32, age max >= age min, end >= start. */
export const CreateLeagueBodySchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    gameFormat: GameFormat.default("FIVE_X_FIVE"),
    competitionType: CompetitionType,
    teamCount: z.number().int().min(2).max(32),
    ageMin: z.number().int().min(0).max(99).optional(),
    ageMax: z.number().int().min(0).max(99).optional(),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    logoUrl: z.url().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.gameFormat === "THREE_X_THREE")
      ctx.addIssue({ code: "custom", path: ["gameFormat"], message: "3x3 is not available in this release" });
    if (v.ageMin !== undefined && v.ageMax !== undefined && v.ageMax < v.ageMin)
      ctx.addIssue({ code: "custom", path: ["ageMax"], message: "ageMax must be >= ageMin" });
    if (v.endDate < v.startDate)
      ctx.addIssue({ code: "custom", path: ["endDate"], message: "endDate must be >= startDate" });
  });

export const LeagueSchema = z.object({
  id: z.string(),
  name: z.string(),
  gameFormat: GameFormat,
  competitionType: CompetitionType,
  teamCount: z.number().int(),
  ageMin: z.number().int().nullable(),
  ageMax: z.number().int().nullable(),
  startDate: z.date(),
  endDate: z.date(),
  logoUrl: z.string().nullable(),
  createdAt: z.date(),
});

export const LeagueEnvelopeSchema = apiSuccessSchema(
  LeagueSchema.extend({
    /** Non-blocking warning: Knockout with a non-power-of-2 team count needs byes. */
    warnings: z.array(z.string()),
  }),
);
export const LeagueListEnvelopeSchema = apiSuccessSchema(z.array(LeagueSchema));
export const LeagueIdParamsSchema = z.object({ id: z.string().min(1) });
