# FIBA Tournament — Back-end

Fastify 5 + TypeScript + Zod (type-provider) + Prisma (SQLite in dev). Layout mirrors `asahilivwell-cp-backend`.

```
prisma/schema.prisma       data model (BRD §8)
prisma.config.ts           Prisma 7 config (DATABASE_URL)
scripts/seed.ts            create the organizer account
src/
  server.ts                listen()
  app.ts                   buildApp(): plugins, then mounts routes.ts under /api
  routes.ts                route table: one line per module (health, auth, leagues…)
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
pnpm dev                      # http://localhost:3000/api  ·  docs at http://localhost:3000/docs
```

## Automated tests (no server needed)
```
pnpm test               # everything (unit + integration), ~6 s
pnpm test:unit          # pure logic: schemas, services, crypto, env
pnpm test:integration   # real HTTP via app.inject() against a throw-away SQLite DB
pnpm typecheck:test     # type-check the test files
```
```
test/
├─ helpers/test-app.ts     createTestContext(): temp DB + app + createUser/login helpers
├─ unit/                   *.test.ts — no DB, no HTTP
└─ integration/            *.test.ts — health, auth (+ rate limit), leagues, CORS
```
New module ⇒ add `test/unit/<name>.*.test.ts` (schema + service rules) and `test/integration/<name>.test.ts` (routes, auth, errors).

## Test the API
- Postman: import both files in `postman/` (collection + `local` environment)
- CLI: `pnpm api:test` (Newman; dev server running)
- Full guide + test-case checklist: `docs/api-testing.md`

## Next modules (from the BRD)
`team`, `registration` (`/register/:token`, token endpoints rate-limited 30/min/IP, hash only), `player`, `review`, `audit`, `file-storage` (CCCD outside web root).
