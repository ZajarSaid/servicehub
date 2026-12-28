# Phase 10 · Automated verification

Run from the repository root with the supported Node version and dependencies installed. Use separate disposable PostgreSQL databases for each suite. Keep real email, upload and notification credentials out of the test environment.

## Baseline

Run `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run db:validate`, `npm test`, `npm run build` and `npm run build:mobile`. Set `BOOKING_TEST_DATABASE_URL` to a local database with a non-UTC default time zone before running unit tests to include the timestamp check. It needs no migrated tables.

## Booking, account and discovery integration tests

Create an empty local database named `servicehub_phase10_test` on `127.0.0.1`. Use a test-only connection string. Set these variables in a temporary PowerShell session and check the target before applying migrations.

```powershell
$env:PHASE10_TEST_DATABASE_URL = 'postgresql://USER:PASSWORD@127.0.0.1:5432/servicehub_phase10_test'
$env:DATABASE_URL = $env:PHASE10_TEST_DATABASE_URL
npm run db:migrate -w @servicehub/web
npm exec -- vitest run --config tests/integration/phase10.config.ts
```

The suite creates unique fixtures and leaves them in the disposable database for inspection. It calls the real route handlers and session services against PostgreSQL. It creates verification tokens locally without sending mail. To check test independence, append `--sequence.shuffle.tests --sequence.seed=10` to the Vitest command.

- Concurrent overlapping holds must have one winner for both provider and customer conflicts. Identical retries return the original booking. Another customer may reuse the same request ID.
- Expiry must free the slot immediately, reject late confirmation and create a single system history event.
- Session checks cover activation, password reset, disabled accounts, unverified accounts, revoked sessions and separation of web and mobile sign-in.
- Provider checks cover ownership, locked profiles, approval, schedule response caching and booking snapshots after edits.
- Concurrent catalog requests must return all 25 published fixtures once across three pages, excluding unpublished listings and pending providers.

## Other suites

Use [Phase 8](phase-8.md) for mocked delivery and verified reviews. Run `npm exec -- vitest run --config tests/integration/phase8.config.ts` with its own fresh database.

Follow [Phase 9](phase-9.md) to provision a separate test administrator and database. Stop other Next.js development processes for this checkout before using the standard Playwright configuration. Run `npm run test:e2e -- --workers=1` to include activation, origin checks, login feedback, admin permissions and scrolling. The management suite expects a fresh database containing only the test administrator.

## Scope

A local Android JavaScript export checks bundling. Installed app behavior is a separate device check. Payment processing and webhook tests remain deferred. Concurrent functional checks do not establish production capacity.

## Local verification record

The first Phase 10 run used PostgreSQL 18, Edge and the local production web build. It passed 17 unit tests, 19 mobile component tests, one Phase 8 integration test, seven Phase 10 integration tests and ten Playwright tests. The browser suite used an isolated copy of the web workspace with a separate development server and longer timeouts. The availability response fix was verified by the Phase 10 integration suite.

The production smoke check used the populated Phase 10 test database. After a warm-up, each endpoint received ten batches of four simultaneous requests over loopback. All 80 responses returned HTTP 200 and `Cache-Control: no-store`. Each catalog page contained 12 services. Timings include response parsing.

| Endpoint               |  Median | 95th percentile |
| ---------------------- | ------: | --------------: |
| `GET /api/v1/health`   | 27.8 ms |         54.0 ms |
| `GET /api/v1/services` | 49.6 ms |        172.3 ms |

These are local observations with a small fixture set. No release threshold or production load target was assumed.
