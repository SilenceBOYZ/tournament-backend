# API Testing Guide

How to test every endpoint of the FIBA Tournament back-end — with **Postman** (GUI), **Newman** (Postman CLI), or plain **curl**.

- Base URL (dev): `http://localhost:3000/api` (all routes live under `API_PREFIX=/api`, mounted in `src/routes.ts`)
- Interactive docs: `http://localhost:3000/docs` (not under /api) (needs `DOCS_ENABLED=true`)
- Postman collection + environment: `back-end/postman/` (import both)

## 1. Prerequisites

```bash
cd back-end
cp .env.example .env          # set JWT_ACCESS_SECRET (>= 32 chars)
pnpm db:push                  # create dev.db
pnpm seed -- admin@fiba.local 'ChangeMe123!' 'Organizer'
pnpm dev                      # http://localhost:3000/api
```

## 2. Response envelope

Every response, success or failure, has the same shape:

```json
{ "statusCode": 200, "success": 1, "meta": {}, "data": {} }
```

| `success` | Meaning | `data` |
|---|---|---|
| `1` | OK | the payload |
| `0` | Error | `{ code, message, details? }` |

Common error codes: `VALIDATION_ERROR` (400), `UNAUTHORIZED` (401), `INVALID_CREDENTIALS` (401), `LEAGUE_NOT_FOUND` (404), `NOT_FOUND` (404).

## 3. Option A — Postman (GUI)

Files (committed in the repo): `back-end/postman/`
- `FIBA Tournament API.postman_collection.json` — every endpoint, with docs + tests
- `local.postman_environment.json` — `baseUrl`, `email`, `password`

1. Postman → **Import** (top-left) → drag **both** files in → **Import**.
2. Top-right environment dropdown → **local** (`baseUrl` = `http://localhost:3000/api`).
3. Run **Auth › Login** first. Its test script stores the JWT in the collection variable `accessToken`; all other requests inherit it as a Bearer token (collection *Authorization* tab).
4. Run **Leagues › Create League** — it stores the new id in `leagueId`, used by **Get League**.
5. Run everything: hover the collection → **⋯ › Run collection** → **Run**.

Each request: **Docs** icon (right sidebar) = fields, rules, responses; **Scripts › Post-response** = the tests; results in the response **Test Results** tab.

After changing endpoints, re-import the collection (choose **Replace**) — or edit in Postman and **Export** (Collection v2.1) back over the file so the repo stays the source of truth.

## 4. Option B — Newman (Postman CLI)

```bash
pnpm dev                      # terminal 1
pnpm api:test                 # terminal 2 — runs the whole collection
```

Equivalent to `pnpm dlx newman run "postman/FIBA Tournament API.postman_collection.json" -e postman/local.postman_environment.json`.
Run one folder: add `--folder Leagues`. Other server: add `--env-var baseUrl=http://localhost:3099/api`.

## 5. Option C — curl

```bash
B=http://localhost:3000/api
```

### 5.1 `GET /health` — public

```bash
curl -s $B/health
```
Expected `200`: `{"statusCode":200,"meta":{},"success":1,"data":{"status":"ok","db":"up"}}`

### 5.2 `POST /auth/login` — public, 10 req/min/IP

```bash
TOKEN=$(curl -s -X POST $B/auth/login -H 'content-type: application/json' \
  -d '{"email":"admin@fiba.local","password":"ChangeMe123!"}' \
  | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).data.accessToken))")
echo $TOKEN
```
Expected `200`: `data: { accessToken, expiresIn: 3600, user: { id, email, name } }`

### 5.3 `POST /leagues` — create tournament (login required)

```bash
curl -s -X POST $B/leagues -H "authorization: Bearer $TOKEN" -H 'content-type: application/json' \
  -d '{"name":"Hanoi Cup","competitionType":"KNOCKOUT","teamCount":6,"ageMin":18,"ageMax":35,"startDate":"2027-02-01","endDate":"2027-02-10"}'
```
Expected `201`: the league + `"warnings":["KNOCKOUT_BYE_WARNING"]` (6 is not a power of 2).

### 5.4 `GET /leagues` — list mine

```bash
curl -s $B/leagues -H "authorization: Bearer $TOKEN"
```
Expected `200`: `data: [ ...leagues, newest first ]`

### 5.5 `GET /leagues/:id` — one tournament

```bash
curl -s $B/leagues/<id> -H "authorization: Bearer $TOKEN"
```
Expected `200`; unknown id or someone else's league → `404 LEAGUE_NOT_FOUND`.

## 6. Test cases checklist

| # | Endpoint | Case | Expected |
|---|---|---|---|
| 1 | GET /health | server up | 200, `db: "up"` |
| 2 | POST /auth/login | valid credentials | 200 + `accessToken` |
| 3 | POST /auth/login | wrong password | 401 `INVALID_CREDENTIALS` |
| 4 | POST /auth/login | unknown email | 401 `INVALID_CREDENTIALS` (same message — no user enumeration) |
| 5 | POST /auth/login | bad email / password < 8 chars | 400 `VALIDATION_ERROR` |
| 6 | POST /auth/login | 11 calls in a minute | 429 |
| 7 | POST /leagues | no token | 401 `UNAUTHORIZED` (checked **before** validation) |
| 8 | POST /leagues | valid Knockout, 8 teams | 201, `warnings: []` |
| 9 | POST /leagues | valid Knockout, 6 teams | 201, `KNOCKOUT_BYE_WARNING` |
| 10 | POST /leagues | `teamCount` 1 or 33 | 400 (AC: 2–32) |
| 11 | POST /leagues | `ageMax` < `ageMin` | 400 `ageMax must be >= ageMin` |
| 12 | POST /leagues | `endDate` < `startDate` | 400 `endDate must be >= startDate` |
| 13 | POST /leagues | `gameFormat: THREE_X_THREE` | 400 (D1: 3x3 disabled) |
| 14 | POST /leagues | missing `name` / `competitionType` | 400 with per-field `details` |
| 15 | GET /leagues | with token | 200, only my leagues |
| 16 | GET /leagues/:id | own id | 200 |
| 17 | GET /leagues/:id | unknown id | 404 `LEAGUE_NOT_FOUND` |
| 18 | any | unknown route (e.g. `/api/nope`, or a call without the `/api` prefix) | 404 `NOT_FOUND` |
| 19 | CORS | preflight from `http://localhost:4200` | 204 + `access-control-allow-origin` |
| 20 | CORS | preflight from another origin | no `access-control-allow-origin` header |

## 7. Adding tests for a new endpoint

1. In Postman add the request to the module's folder: URL `{{baseUrl}}/<path>`, Auth *Inherit* (organizer) or *No Auth* (public), a description (docs), and **Post-response** tests (`pm.test(...)`); if the next request needs an id → `pm.collectionVariables.set("teamId", ...)`. Then **Export** (v2.1) over `postman/FIBA Tournament API.postman_collection.json`.
2. Add rows to the checklist in §6.
3. Run `pnpm api:test` — it must stay green before the endpoint is considered done.

## 8. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `EADDRINUSE :3000` | an old server is still running → `netstat -ano \| grep :3000`, then `taskkill /PID <pid> /F` |
| Every request 401 | run **Auth › Login** first; token expires after `ACCESS_TOKEN_TTL_SECONDS` (3600) |
| Login 401 | account not seeded → run the `pnpm seed` command in §1 |
| Login 429 | rate limit — wait one minute |
| `{{leagueId}}` sent literally | run **Create League** first |
| Requests go to the wrong host / 404 everywhere | environment **local** not selected (top-right) |
| Browser CORS error | origin not in `CORS_ALLOWED_ORIGINS` (`.env`) |
| `/docs` 404 | set `DOCS_ENABLED=true` |
