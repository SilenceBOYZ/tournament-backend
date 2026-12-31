import { z } from "zod";

import { apiSuccessSchema } from "../../utils/api-response";

export const LoginBodySchema = z.object({
  email: z.email().transform((v) => v.toLowerCase()),
  password: z.string().min(8).max(128),
});

export const LoginEnvelopeSchema = apiSuccessSchema(
  z.object({
    accessToken: z.string(),
    expiresIn: z.number().int(),
    user: z.object({ id: z.string(), email: z.string(), name: z.string() }),
  }),
);
