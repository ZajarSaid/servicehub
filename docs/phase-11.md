# Phase 11 · Deployment preparation

**Status — local preparation only.** No deployment, remote migration, paid build, store submission or outbound delivery is authorized. Payments and webhooks remain deferred. Booking confirmation still uses the existing hold workflow.

## Vercel project settings

Import the GitHub repository as one Next.js project for the admin site, account pages and API. Use `main` for production. Follow [Vercel's monorepo setup](https://vercel.com/docs/monorepos).

| Setting                                                    | Value                                                                                                                                                                 |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Root Directory                                             | `apps/web`                                                                                                                                                            |
| Include files outside the root directory in the Build Step | Enabled for `packages/shared`, the root lockfile and TypeScript config                                                                                                |
| Framework Preset                                           | Next.js                                                                                                                                                               |
| Node.js                                                    | 24.x                                                                                                                                                                  |
| Install Command                                            | From the repository root, `npm ci --workspace=@servicehub/web --include-workspace-root --include=dev`. Leave automatic npm installation enabled unless overriding it. |
| Build Command                                              | `npm run build` in the web workspace                                                                                                                                  |
| Output Directory                                           | Next.js default                                                                                                                                                       |

The web build generates Prisma Client before compiling Next.js. Do not override it with bare `next build`. Generation does not apply migrations. Check the selected database and apply reviewed migrations separately before serving traffic.

Use Production scope for production secrets. Give Preview its own isolated database and test integrations or leave it unconfigured. Never copy a development environment file wholesale. Set `APP_ORIGIN` to the exact stable HTTPS origin without a trailing slash. If Vercel assigns a different domain, correct the origin and redeploy before testing sign-in or email links. Start with `NOTIFICATION_DELIVERY=disabled` and keep the local worker separate until the scheduled delivery cutover.

For the first smoke test, request `/api/v1/health`, then check `/admin` while signed out and verify `/api/v1/services` against the intended database. A successful health response alone does not verify PostgreSQL.

## Decisions before release

| Decision     | Required input                                                                                                                                      |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web and API  | Hosting account, region, staging and production hostnames, public HTTPS origin, proxy ownership and release operator                                |
| PostgreSQL   | Separate staging and production targets, connection and migration roles, database transport settings, backup retention and tested restore procedure |
| Integrations | Verified sender, approved Cloudinary folders, push credentials, whether to enable the delivery worker and who monitors it                           |
| Native apps  | Supported platforms, Android package, iOS bundle identifier, signing owners, release versions and distribution channels                             |
| Links        | Confirm the current `servicehub://sign-in` return path or approve a domain-based link strategy                                                      |

Do not guess permanent identifiers or replace the existing Expo owner, project ID or scheme. No hosting provider, EAS plan or signing profile is selected here.

For cron-job.org, the web deployment also acts as the delivery worker. Follow the [scheduled delivery checklist](phase-8.md#scheduled-delivery-on-vercel-with-cron-joborg) instead of starting a separate polling process. Only enable delivery on one host.

## Offline configuration checks

From the repository root, run the check separately for each environment. Supply a protected dotenv file as the last argument to check that file alone. Omit the file to check only the current process environment. The command never loads workspace dotenv files implicitly, connects to services, starts a worker or prints the supplied values.

```powershell
npm run release:check -- web apps/web/.env.example
npm run release:check -- worker apps/web/.env.example
npm run release:check -- android apps/mobile/.env.example
npm run release:check -- ios apps/mobile/.env.example
```

The development examples intentionally fail release checks. Exit code 1 indicates configuration findings. Exit code 2 indicates invalid usage or an unreadable input. Check the actual injected variables in each release environment. A pass does not validate DNS, provider access, proxy trust, database TLS, signing, app links or store approval.

| Component          | Configuration                                                                                                                                                                                                                                                                                                                            |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web                | Inject `DATABASE_URL`, `APP_ORIGIN`, `RESEND_API_KEY`, `AUTH_EMAIL_FROM`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`. Set the optional image folders per environment.                                                                                                                                     |
| Origin and ingress | Use the exact browser origin such as `https://admin.example.org` without a path or trailing slash. Preserve the external host and origin. Leave `AUTH_CLIENT_IP_HEADER` empty unless the trusted ingress replaces the header. Without it the source rate limit uses a shared bucket. Allow the API's 2,810,000-byte image request limit. |
| Delivery worker    | Inject database and mail settings separately. Supply `EXPO_ACCESS_TOKEN` if required. Only the approved worker receives `NOTIFICATION_DELIVERY=enabled`. The web app can still send account and approval mail while this worker is disabled.                                                                                             |
| Mobile             | Set only public app configuration such as `EXPO_PUBLIC_API_URL=https://admin.example.org/api/v1` before bundling. Do not include admin credentials or server secrets. Keep signing materials outside the repository.                                                                                                                     |
| Admin provisioning | Supply `SERVICEHUB_ADMIN_EMAIL` and `SERVICEHUB_ADMIN_PASSWORD` only for the one-time provisioning command. Remove them from the process immediately afterward.                                                                                                                                                                          |

Keep secrets in the host's protected environment. Do not copy local dotenv files into a release artifact. The optional dotenv check expects plain dotenv assignments. Review the [web template](../apps/web/.env.example) and [mobile template](../apps/mobile/.env.example).

## Local rehearsal

1. Use a clean checkout of the intended revision with the Node version range in the root package manifest. Run `npm ci` from the root. Include development dependencies during compilation and migration preparation.
2. Set `DATABASE_URL` to a disposable PostgreSQL instance. Verify the host and database before any migration. Run `npm run db:validate`, `npm run db:generate` and `npm run db:migrate -w @servicehub/web`. Repeating the migration command on the same rehearsal database should report no pending migrations.
3. Run the [Phase 10 checks](phase-10.md) with their dedicated databases. Run `npm run build`. For a checkout with an existing Next dev server, keep browser tests isolated from it.
4. From the repository root, use a clean mobile environment with only the intended public API URL. These PowerShell commands create separate Android and iOS outputs on Windows.

```powershell
Push-Location apps/mobile
try {
  ../../node_modules/.bin/expo.cmd export --platform android --output-dir ../../dist/rehearsal/android
  ../../node_modules/.bin/expo.cmd export --platform ios --output-dir ../../dist/rehearsal/ios
} finally {
  Pop-Location
}
```

These exports check JavaScript bundling and assets only. They cannot be installed or submitted. The owner handles physical-device checks, including safe areas, keyboard and login errors, launcher icons, expired badges, session persistence, links and notifications.

## Operator sequence after explicit approval

1. Record the revision, previous working artifact and environment, database backup identifier, restore rehearsal and rollback owner. Review pending SQL, including the notification migration that schedules reminders for existing confirmed appointments. Keep delivery paused.
2. Rehearse on staging first with isolated email, image and push destinations. Verify the approved database target again. Apply reviewed migrations once using the workspace migration command. Run the application against that schema before promoting the release.
3. Serve the web workspace using `npm run start -w @servicehub/web` with the host's `PORT`. Retain required workspace dependencies, the generated Prisma client and Next production output. The server handles REST requests, admin sessions and post-response authentication mail.
4. Provision a new administrator only when required using `npm run auth:create-admin -w @servicehub/web`. Check the smoke tests below using authorized test accounts.
5. Review queued notifications and intended recipients before enabling delivery. The foreground worker command is `npm run notifications -w @servicehub/web`. It requires the worker script and TypeScript mail transport source at runtime. Use a supported Node runtime with native TypeScript stripping such as Node 24. See [delivery operations](phase-8.md).
6. Obtain release approval separately for each native build and store submission. Confirm identifiers, signing, version numbers, push setup and API URL before building. Keep older mobile clients compatible during rollout.

### Smoke checks and rollback

- Expect `GET /api/v1/health` to return HTTP 200 and `{"status":"ok"}`. This checks HTTP reachability only. Verify database access separately with `GET /api/v1/services` and a signed-in admin read.
- Confirm signed-out admin redirects, login and logout, protected responses, registration and recovery on approved test accounts. Verify role separation, discovery, availability, booking and cancellation. Use controlled recipients and assets for mail, push and uploads.
- Watch HTTP errors, latency, database connection usage, authentication failures and stuck or failed deliveries. Redact credentials, personal data, cookies, tokens and link fragments.
- If critical flows fail, halt promotion and pause delivery. Restore the previous compatible web artifact and configuration. Check migration compatibility before switching back. Preserve booking history and delivery state. Use a reviewed forward correction or separately approved restore for incompatible data changes. Never reset production or replay queued messages blindly.

## REST reference

Routes below are relative to `/api/v1`. Send JSON for writes. Mobile sessions use `Authorization: Bearer <opaque-token>`. Web admin login uses `X-ServiceHub-Client: web`, the configured browser origin and an HTTP-only session cookie. Use [shared schemas](../packages/shared/src) for payload shapes and the [route handlers](../apps/web/src/app/api/v1) for precise status codes.

| Route                                   | Methods                           | Access and purpose                                                                                 |
| --------------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------- |
| `/health`                               | GET                               | Public HTTP check                                                                                  |
| `/auth/{action}`                        | POST                              | Register, login, logout, activate, resend-activation, forgot-password and reset-password           |
| `/auth/session`                         | GET                               | Read the current session                                                                           |
| `/profile`                              | GET, PATCH                        | Customer or provider's own profile, including provider application submission                      |
| `/services`                             | GET, POST, PATCH                  | Published catalog, provider listings with `mine=1`, approved provider writes, updates by `id`      |
| `/availability`                         | GET, PUT                          | Provider schedule and approval status, approved provider writes                                    |
| `/bookings`                             | GET, POST, PATCH                  | Own bookings, customer slots with `serviceId` and `date`, customer holds and permitted transitions |
| `/bookings/{id}/review`                 | POST                              | Customer review of a completed booking                                                             |
| `/providers/{id}/reviews`               | GET                               | Customers and the approved provider concerned                                                      |
| `/notifications`, `/notifications/{id}` | GET, PATCH respectively           | Own inbox and read acknowledgement                                                                 |
| `/device-tokens`, `/device-tokens/{id}` | GET and POST, DELETE respectively | Current session's push registration                                                                |

Use a stable customer-scoped `requestId` for retries of the same hold. Display appointments in Africa/Dar_es_Salaam and prices in whole TZS.
