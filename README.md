# FIBA Tournament — Back-end

Fastify 5 + TypeScript + Zod (type-provider) + Prisma (SQLite in dev). Layout mirrors `asahilivwell-cp-backend`.

```
prisma/schema.prisma       data model (BRD §8)
prisma.config.ts           Prisma 7 config (DATABASE_URL)
scripts/seed.ts            create the organizer account
src/
  server.ts                listen()
  app.ts                   buildApp(): plugins + modules
  env.ts                   Zod-validated env
  plugins/                 prisma, jwt (app.authenticate), security, api-reference
  modules/<name>/          index.ts · *.controller.ts · *.service.ts · *.repository.ts · *.schema.ts
  utils/                   api-response ({statusCode,success,meta,data}), errors (AppError), crypto (tokens)
  generated/prisma/        generated client (git-ignored)
test/                      tap tests (run against dist/)
```

## Run

```
cp .env.example .env          # set JWT_ACCESS_SECRET
pnpm db:push                  # create dev.db
pnpm seed -- admin@fiba.local 'ChangeMe123!' 'Organizer'
pnpm dev                      # http://localhost:3000  ·  docs at /docs
```

## Next modules (from the BRD)
`team`, `registration` (`/register/:token`, token endpoints rate-limited 30/min/IP, hash only), `player`, `review`, `audit`, `file-storage` (CCCD outside web root).
