# Local Development and Deployment

## Local API and frontend

Requirements: Python 3.12 and Node.js 24.24.0 (npm 11.21.3; see `.nvmrc` and `frontend/package.json`).

```powershell
cd DoupeDraka
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --require-hashes -r requirements-dev.lock
python -m uvicorn app.api:app --reload
```

In another PowerShell:

```powershell
cd DoupeDraka/frontend
npm ci
npm run dev
```

API docs: `http://127.0.0.1:8000/docs`; Vite: `http://127.0.0.1:5173`.
Opening Vite outside Telegram intentionally shows the authentication gate.

## Telegram Mini App development

1. Configure a real Telegram bot token in the private root `.env`; do not share or
   commit it.
2. Run the API and frontend as above.
3. Expose port 5173 with a temporary HTTPS tunnel such as `ngrok http 5173`.
4. Set `NGROK_HOST` in `frontend/.env` to the tunnel hostname only, then restart Vite.
5. Set the bot's Mini App menu button to the HTTPS URL and open it inside Telegram.

Only use a temporary tunnel for your own QA and stop it afterward. The browser E2E
suite uses synthetic signed `initData` and does not require Telegram or a real token.
Synthetic Telegram auth for automated play is implemented in
[`frontend/e2e/telegram.ts`](../frontend/e2e/telegram.ts) (`mockTelegramWebApp`) — that
harness is the machine SOT for Mini App sign-in during Playwright runs; opening bare Vite
in Chromium without the mock still shows the browser account gate.

### Railway runtime SHA (machine prep)

After a deploy, compare the live commit to the invite tip without pasting secrets:

```powershell
$env:RAILWAY_PUBLIC_BASE_URL = "https://<your-railway-host>"
$env:INVITE_EXPECTED_SHA = "<green CI head_sha>"
.\scripts\verify_railway_invite_from_env.ps1
```

Direct Python equivalent: [`tools/verify_railway_invite_sha.py`](../tools/verify_railway_invite_sha.py)
(`GET /health` or `/api/health` → `git_sha` when `RAILWAY_GIT_COMMIT_SHA` or
`DEPLOY_GIT_SHA` is set on the service). Exit **0** on match; exit **2** when health has no
`git_sha`. If env vars are unset, the PowerShell helper exits **0** with a skip message — it
does not fabricate SHA values.

### Live Railway smoke (CI optional tier)

Parallel to Playwright `mockTelegramWebApp` (Chromium cannot host inside Telegram):

```powershell
$env:RAILWAY_PUBLIC_BASE_URL = "https://<your-railway-host>"
# optional:
$env:INVITE_EXPECTED_SHA = "<green tip sha>"
node tools/smoke_railway_live.mjs
```

Playwright variant (same env, no local API/Vite):  
`cd frontend && npx playwright test -c e2e/railway-live-smoke.config.ts`

GitHub Actions job `railway live smoke (optional)` runs the Node script when repository
variable `RAILWAY_PUBLIC_BASE_URL` is set; optional `INVITE_EXPECTED_SHA` enables SHA
compare. Unset URL → skip exit **0** (matrix E2E unchanged).

## Friend beta deploy path (agent branch)

**Player-facing tip:** ship from `agent/nightly-development` until the owner merges to
`main`. After each green CI run on the invite branch, set `INVITE_EXPECTED_SHA` to that
run’s `head_sha` (see STATE / Actions). `main` may lag; UI work does **not** require
Railway login from agents — only the owner runs SHA smoke against prod.

| Path | Status | Owner action |
|------|--------|--------------|
| **Railway** (historical prod Mini App + bot) | Documented above (`RAILWAY_PUBLIC_BASE_URL`, `verify_railway_invite_sha.py`) | Deploy API + frontend + bot; run SHA script after push |
| **Fly.io** (`fly.toml`, manual `flyctl` / `scripts/fly_first_deploy.ps1`) | Optional; not in-repo GHA — deploy is owner-driven | Configure `FLY_API_TOKEN` locally if using CLI; not a gate for local UI commits |
| **`main` merge** | Optional CI job when `NIGHTLY_PROMOTE_ENABLED=true` | Merge when WebView + prod SHA acceptance pass (EXECUTION_SEQUENCE §19) |

### Pipeline automation (commit → phone)

Honest split between **fully automated** steps (after one-time secrets) and **owner-once**
setup. Agents never commit real tokens; use GitHub **Secrets** and **Variables** only.

| Step | Automated when secrets/vars set | Requires Rada once |
|------|----------------------------------|---------------------|
| CI gate on push | Always (`ci.yml`) — **full** matrix on `main` **and** `agent/nightly-development` (no fast-only nightly) | — |
| Fly deploy after green CI | **Manual** — no `post-ci-deploy.yml` (removed); run `flyctl deploy` or `scripts/fly_first_deploy.ps1` after local/CI acceptance | `flyctl auth login`; `fly tokens create deploy -a doupedraka`; optional `gh secret set FLY_API_TOKEN` for future automation |
| Fly `MINI_APP_URL` / `CORS_ORIGINS` | Set from live `*.fly.dev` hostname after deploy | First-time `fly_first_deploy.ps1` if app/volume missing |
| Bot process on Fly | `flyctl scale count app=1 bot=1` in deploy job | — |
| Telegram menu button | `BOT_TOKEN` secret → `scripts/ci/telegram_set_menu_button.sh` | BotFather domain allowlist for HTTPS host (Telegram policy) |
| Railway Stars / env | **Manual** Railway dashboard / CLI — `railway-env-sync.yml` workflow **removed** | Railway token + IDs from dashboard; optional value secrets below |
| Promote `agent/nightly-development` → `main` | `vars.NIGHTLY_PROMOTE_ENABLED=true` + **full** CI gate green (all E2E shards + backend jobs) | `NIGHTLY_PROMOTE_TOKEN` (PAT) if `main` is branch-protected |

**One-time GitHub setup (PowerShell, no secret values echoed):**

```powershell
# Fly deploy bot (read/deploy only)
flyctl auth login
fly tokens create deploy -a doupedraka | gh secret set FLY_API_TOKEN --repo RadaCz/DoupeDraka

# Telegram bot (same token as local .env BOT_TOKEN)
gh secret set BOT_TOKEN --repo RadaCz/DoupeDraka

# Optional Railway GraphQL sync
gh secret set RAILWAY_TOKEN --repo RadaCz/DoupeDraka
gh secret set RAILWAY_PROJECT_ID --repo RadaCz/DoupeDraka
gh secret set RAILWAY_ENVIRONMENT_ID --repo RadaCz/DoupeDraka
gh secret set RAILWAY_SERVICE_ID --repo RadaCz/DoupeDraka
# Optional runtime toggles (repo secrets, not committed):
gh secret set TELEGRAM_STARS_ENABLED --repo RadaCz/DoupeDraka   # e.g. true
gh secret set CLOSED_BETA_LITE_ONLY --repo RadaCz/DoupeDraka      # e.g. 0

# Optional auto-promote after green CI
gh variable set NIGHTLY_PROMOTE_ENABLED --repo RadaCz/DoupeDraka -b true
gh secret set NIGHTLY_PROMOTE_TOKEN --repo RadaCz/DoupeDraka     # PAT with contents + PR merge

# Public smoke URLs (not secret)
gh variable set FLY_PUBLIC_BASE_URL --repo RadaCz/DoupeDraka -b "https://doupedraka.fly.dev"
```

**In-repo GitHub Actions (sole workflow file):**

| File | Role |
|------|------|
| `.github/workflows/ci.yml` | Full gate on `main` + `agent/nightly-development`; optional `promote-main` after entire matrix green (flag-gated) |

Deploy/sync workflows (`fly-deploy.yml`, `post-ci-deploy.yml`, `railway-env-sync.yml`, `docs-daily-flush.yml`, `docs-contracts.yml`, `ci-verify.yml`) were **removed** — contract tests in `tests/test_deploy_workflows.py` enforce **only** `ci.yml` remains. Fly/Railway deploys are **manual** (see scripts above).

**Verify repo secrets (names only):** `gh secret list --repo RadaCz/DoupeDraka` and
`gh variable list --repo RadaCz/DoupeDraka`. Empty output = automation steps skip or fail with
annotated errors (not zero-touch yet).

### Telegram Stars + bot (Railway)

Real Stars checkout is **off** unless the API sees `TELEGRAM_STARS_ENABLED=true` (alias
`telegram_stars_enabled`) **and** a valid bot token. Economy payload exposes
`stars_payments_enabled`; Settings shows purchase rows only when that flag is true inside
the Telegram Mini App.

**Owner verification (no secrets in chat):**

1. Deploy tip with bot + API on Railway; set `MINI_APP_URL` to the public HTTPS frontend.
2. Enable Stars only when ready: `TELEGRAM_STARS_ENABLED=true` on the API service.
3. Open **Více → Settings** in Telegram; confirm balance card + tier list render (fantasy
   brass/gold chrome). If Stars are on, tap a package — purchase must open inside Telegram
   (browser shows “Open this purchase inside the Telegram Mini App.”).
4. `GET /health` → compare `git_sha` to invite tip.

Lite beta (`LLM_PROVIDER=fallback` / lite-only narration) hides purchase UI by design.

### Ch1 → Green Hand → Echo Ward (machine spine)

Organic play does **not** use `/__e2e/` seeds. Machine hooks:
`tests/test_e2e_hooks.py` (echo ward / green hand flags) and journey spine E2E on CI.
Showstoppers for a Ch1-complete demo (P2 — fix only if blocking): unmodeled SRD spell
catalog beyond scene vertical slices; physical WebView; levels **6–10** content breadth
(deferred — MVP classes playable at low tier today).

## Database and containers

### SQLite (local default)

SQLite is the default development database (`sqlite+aiosqlite:///./data/dnd.db`).
`init_db()` still calls `create_all` for fast local bootstrap; prefer Alembic when sharing
schema with production.

### PostgreSQL (production)

Use asyncpg:

```env
DATABASE_URL=postgresql+asyncpg://doupe:doupe@localhost:5432/doupedraka
DB_POOL_SIZE=10
DB_MAX_OVERFLOW=20
DB_BOOTSTRAP=none
```

Set `DB_BOOTSTRAP=none` in production so startup does not run `create_all`; apply schema with Alembic only. Local SQLite dev keeps the default `create_all`.

Docker Compose includes Postgres 16 (persistent volume `pgdata`):

```powershell
Copy-Item .env.docker.example .env.docker
# Align POSTGRES_PASSWORD and DATABASE_URL in .env.docker
docker compose --env-file .env.docker up -d postgres
docker compose --env-file .env.docker run --rm api alembic upgrade head
docker compose --env-file .env.docker up -d api frontend bot
```

Migrations (clean database):

```powershell
alembic upgrade head
```

Revision chain head is **`v008`** (`v006` adds `events.resolution_json`; `v007` adds receipt billing settlement; `v008` adds Telegram Stars invoices).

Set `PYTEST_DATABASE_URL` to the same URL when running concurrency tests against Postgres (as in CI).

Product agents develop on **`agent/nightly-development`** only. Do not edit or push
`main` directly; owner-controlled promotion happens only after the full CI gate,
production SHA evidence, Telegram WebView smoke, and closed-alpha acceptance. Deploy or
tag releases from the promoted `main` commit with green backend, Docker/Alembic,
Postgres, frontend, and E2E evidence.

**Historical application baseline (2026-12-04):** `c7c2e16b722827198d5dcadf7b6964506e7f3a1b` on **`main`**
— CI run **[47348334479](https://github.com/RadaCz/DoupeDraka/actions/runs/47348334479)** **6/6 success** (DM-2B). Alembic head: **`v006`**
(journal `resolution_json`). **Billing Sprint 37.4 settlement** remains **deferred** in app code.

**Railway (legacy):** a GitHub-connected single-service Dockerfile deployment was used;
prefer **Fly.io** for new deploys (see below).

### Fly.io (production Mini App — free tier, no card)

Single image from root `Dockerfile` (FastAPI + `frontend/dist` on port **8000**).

1. Install CLI: [fly.io/docs/hands-on/install-flyctl/](https://fly.io/docs/hands-on/install-flyctl/) (or `flyctl` from [superfly/flyctl releases](https://github.com/superfly/flyctl/releases)).
2. `flyctl auth signup` or `flyctl auth login` (owner — agent cannot complete interactive login).
3. From repo root: `.\scripts\fly_first_deploy.ps1`  
   Creates app **`doupedraka`** (if missing), volume `doupedraka_data` for SQLite, imports secrets from `.env.docker` / `.env`, deploys with `DEPLOY_GIT_SHA`.
4. Set `MINI_APP_URL` and `CORS_ORIGINS` to `https://<app>.fly.dev` (or custom domain), then `flyctl secrets set MINI_APP_URL=… CORS_ORIGINS=… -a doupedraka` and redeploy if needed.
5. Telegram **bot** uses **long polling** (`app/bot.py`), not HTTP webhooks — after deploy: `flyctl scale count bot=1 -a doupedraka`. Update **BotFather** Menu Button to `MINI_APP_URL` (not `setWebhook`).
6. Deploy is **manual** (`flyctl deploy` / `scripts/fly_first_deploy.ps1`); optional repository secret `FLY_API_TOKEN` for local or future automation — **no** in-repo Fly deploy workflow.

**Postgres instead of SQLite:** attach `fly postgres` and set secret `DATABASE_URL=postgresql+asyncpg://…` + `DB_BOOTSTRAP=none`. Migrate Railway data with `pg_dump` / `pg_restore` (owner).

**Custom domain:** `flyctl certs add your.domain -a doupedraka` → DNS CNAME/A per `flyctl certs show`.

Live smoke (same as Railway helper): set `INVITE_BASE_URL` or `RAILWAY_PUBLIC_BASE_URL` to the Fly HTTPS origin and run `node tools/smoke_railway_live.mjs`.

Do not confuse Fly with the optional self-hosted Docker staging runbook below.

Canonical status: [`NIGHTLY_DEVELOPMENT_STATE.md`](NIGHTLY_DEVELOPMENT_STATE.md) + [`CANONICAL_PRIORITY.md`](CANONICAL_PRIORITY.md).

## Continuous integration (GitHub Actions)

**Triggers:** push to **`main`** and **`agent/nightly-development`** (plus pull requests). There is **no** `ci-fast.yml` and **no** fast-only nightly path — both branches run the same **full** `.github/workflows/ci.yml` gate on code pushes.

**Job order (fail-fast):**

1. `changes` → optional `docs-buffer-gate` (docs-only nightly pushes only)
2. `contracts` — harness validate, contract pytest bundle
3. In parallel after contracts: `backend`, `backend-postgres`, `runtime-image-proof`, `backend-slow`, `frontend`
4. `e2e-deps` in parallel with **`frontend`** (Playwright/npm warm; the E2E matrix waits for both)
5. `e2e` matrix (**19** shards: chapter one critical/spine primary/spine clean first run/spine captive/spine cellar/spine market/spine finale/rogue/fighter/cleric/wizard/alternate, regression combat-saves/open-intent/class-cellar/resume-inventory, responsive layout, visual play screen, extended smoke)

**Concurrency:** on `agent/nightly-development`, `cancel-in-progress: true` cancels stale runs; `main` keeps `cancel-in-progress: false`.

| Job | Purpose |
|-----|---------|
| `contracts` | Contract bundle + game-design gate pytest subset |
| `backend` | `secret_scan.py` + pytest fast layer (`-m "not slow"`) |
| `backend-slow` | pytest slow layer (`-m slow`) |
| `backend-postgres` | Postgres, Alembic, full fast-layer and billing checks |
| `runtime-image-proof` | Docker API/frontend images, catalog smoke, runtime-image Alembic upgrade/check |
| `frontend` | Vitest, typecheck, production build |
| `e2e-deps` | npm/Python/Playwright cache warm (parallel with frontend) |
| `e2e` | Playwright matrix via `e2e/run-tests.mjs` |

**Promote:** optional job `promote-main` inside `ci.yml` runs only after **workflow success** on the full gate — all required jobs including every `e2e` shard on non–docs-only pushes. Post-CI deploy is **manual** (no `post-ci-deploy.yml`).

`docs_only` pushes skip the heavy matrix but still run `contracts` (STATE tip-only changes on nightly are rejected by `docs-buffer-gate`).

**Secret scan limits:** `scripts/secret_scan.py` scans **tracked** text files and skips
binary extensions plus `SKIP_DIRS` (including `frontend/e2e`) and `SKIP_FILES` (test
fixtures such as `frontend/e2e/telegram.ts`). It does **not** replace a full history
audit; see `scripts/audit_secret_hygiene.py` for path-only historical notes.

**E2E vs Telegram:** Playwright uses synthetic signed `initData` and a temporary database.
Screenshot specs may seed API state via fixtures — captured PNGs do **not** prove a human
played the same scenario on production engine data. Physical Telegram WebView QA is separate.

## Self-hosted staging deployment (Lite-first, optional)

Operational runbook (historical detail): [`archive/historical/STAGING_RUNBOOK_V1.md`](archive/historical/STAGING_RUNBOOK_V1.md) (architecture, env, migrations, backup/rollback, smoke tests).

**Compose stack:** root `docker-compose.yml` builds API (`Dockerfile`), production frontend
(`frontend/Dockerfile` + `frontend/nginx.conf` proxy `/api` → `api:8000`), Postgres 16 (`pgdata`
volume), and Telegram bot (`python -m app.bot`). Public staging merges
**`docker-compose.staging.yml`**: resets Postgres/API/bot ports, binds frontend **`127.0.0.1:5173:80`**
only (HTTPS terminates on host reverse proxy).

**First staging deploy order** (detail v [`archive/historical/STAGING_RUNBOOK_V1.md`](archive/historical/STAGING_RUNBOOK_V1.md) §4–§6):

1. Configure `.env.docker` on the server (never commit).
2. `python scripts/staging_preflight.py .env.docker --mode staging` → exit 0.
3. `docker compose … config` — requires **Compose v2.24+** (`ports: !reset` in staging overlay).
4. `up -d postgres` → wait healthy.
5. `run --rm api alembic upgrade head`.
6. `up -d api frontend bot` (+ HTTPS reverse proxy to `127.0.0.1:5173`).
7. Verify `/api/health` and `/api/ready` over HTTPS, then Telegram Mini App smoke.

```powershell
Copy-Item .env.docker.example .env.docker
# Edit on the server only — never commit.
python scripts/staging_preflight.py .env.docker --mode staging
docker compose --env-file .env.docker -f docker-compose.yml -f docker-compose.staging.yml config
docker compose --env-file .env.docker -f docker-compose.yml -f docker-compose.staging.yml up -d postgres
docker compose --env-file .env.docker -f docker-compose.yml -f docker-compose.staging.yml run --rm api alembic upgrade head
docker compose --env-file .env.docker -f docker-compose.yml -f docker-compose.staging.yml up -d api frontend bot
```

Until steps 1–7 pass on a real host, staging is **not verified for players** (repository
artifacts alone are insufficient).

Lite-first staging requires `DB_BOOTSTRAP=none`, `LLM_PROVIDER=fallback`,
`postgresql+asyncpg` `DATABASE_URL` aligned with `POSTGRES_*`, HTTPS `MINI_APP_URL`, and
matching `CORS_ORIGINS`. Local dev may use plain `docker-compose.yml` with published ports.

HTTPS terminates at an external reverse proxy (Caddy/nginx) in front of the frontend
container; do not expose `vite` dev server on staging.

## Continuous integration (caching)

**Dependency caching (od `0112747`):**

- `setup-python` with `cache: pip` keyed on `requirements-dev.lock` (all Python jobs).
- `setup-node` with `cache: npm` on `frontend/package-lock.json` (frontend + e2e).
- `actions/cache` on `~/.cache/ms-playwright` keyed on `hashFiles('frontend/package-lock.json')`.
  Install step still runs `npx playwright install --with-deps chromium`; on cache hit downloads are skipped.

`docker compose up --build` is configured for the API, bot, and frontend. The API
runtime image ships `alembic.ini`, `alembic/`, and the `alembic` CLI (equivalent:
`python -m alembic`). Before the first run (and before upgrades), apply migrations
inside the API image:

```powershell
docker compose run --rm api alembic upgrade head
```

Set `MINI_APP_URL` to the public HTTPS origin of the frontend service so `/start` can
open the Mini App. API exposes `/health` for liveness and `/ready` after the database
answers `SELECT 1`.

## Narration provider

The default `LLM_PROVIDER=fallback` runs without a model. For local Ollama, set
`LLM_PROVIDER=ollama`, configure `OLLAMA_URL` and `OLLAMA_MODEL`, and start Ollama.
Narration failure falls back without blocking or undoing a committed turn.

Real payments are not enabled. Top-up routes remain admin-gated; do not configure a
production payment flow without a separate product/security review.

## Admin telemetry

Set `ADMIN_API_KEY` (alias: `ADMIN_TOKEN`) in the API `.env`. Pass it as the
`X-Admin-Token` header on admin routes.

```powershell
curl -s -H "X-Admin-Token: $env:ADMIN_API_KEY" http://127.0.0.1:8000/admin/stats
```

The response includes character counts, deaths per character, popular shop items,
and LLM fallback rates from the first-party `analytics_events` table (no third-party
analytics SDK).

## Seed script (QA / load smoke)

From the repo root with the same `DATABASE_URL` as the API:

```powershell
python scripts/seed_test_data.py
```

This creates user `qa_seed_player`, five leveled characters with varied inventories,
and fifty random engine turns plus journal rows. Use it to exercise the UI and DB
without manual play.

## Load testing

Start the API with optional mock narration (no external LLM calls):

```env
LOAD_TEST_ENABLED=true
ACTION_RATE_LIMIT=240/minute
AUTH_RATE_LIMIT=240/minute
```

```powershell
python scripts/load_test.py --base-url http://127.0.0.1:8000 --users 20 --turns 5 --mock-llm
```

The script reports engine vs narration latency percentiles and prints in-process
gateway hit counters from `GET /health`.

## Health check

`GET /health` returns version, uptime, database dialect/status, configured LLM providers,
and gateway metrics. `GET /ready` remains a minimal `SELECT 1` probe for orchestrators.

## Known deprecation warnings (documented, not yet refactored)

- FastAPI `@app.on_event("startup")` — migrate to lifespan handlers when touching `app/api.py` startup.
- `datetime.utcnow()` in `app/api.py` — replace with timezone-aware `datetime.now(datetime.UTC)` in a focused pass.

## Agent local test workflow

Condensed from archived [`archive/historical/DEVELOPMENT_WORKFLOW_V1.md`](archive/historical/DEVELOPMENT_WORKFLOW_V1.md) (Sprint 28). Full historical staging runbooks: [`archive/historical/STAGING_RUNBOOK_V1.md`](archive/historical/STAGING_RUNBOOK_V1.md), [`archive/historical/STAGING_DEVICE_VALIDATION_V1.md`](archive/historical/STAGING_DEVICE_VALIDATION_V1.md). **Invite QA (living):** [`QA_PLAYTEST_PROTOCOL.md`](QA_PLAYTEST_PROTOCOL.md), [`CLOSED_ALPHA_PLAYTEST_NOTES.md`](CLOSED_ALPHA_PLAYTEST_NOTES.md).

| Goal | Command (repo root, PowerShell) |
|------|----------------------------------|
| Fast diagnostic | `.\scripts\run_tests.ps1 fast` |
| Stop on first failure | `.\scripts\run_tests.ps1 diagnose` |
| Gameplay regressions | `.\scripts\run_tests.ps1 regress` |
| Slow story sims | `.\scripts\run_tests.ps1 slow` |
| Full pytest | `.\scripts\run_tests.ps1 full` |
| Frontend unit | `cd frontend; npm run test -- --run` |
| Frontend build | `cd frontend; npm run build` |
| E2E (local matrix) | `cd frontend; npm run test:e2e` |
| Agent gates (pre-commit) | `python tools/agent_gates.py pre-commit` |

**Postgres-only:** set `PYTEST_DATABASE_URL`, `alembic upgrade head`, then concurrency/migration tests per [`CI_AND_QUEUE_FOUNDATION.md`](CI_AND_QUEUE_FOUNDATION.md).

**Widen suite when:** UI-only → Vitest for touched files; engine rules → `regress` + blast map ([`agent-skills/blast-radius-map.md`](agent-skills/blast-radius-map.md)); API/DB → integration + Alembic job tests. Branch discipline and push gates: [`AGENT_CONTRACT.md`](../AGENT_CONTRACT.md).
