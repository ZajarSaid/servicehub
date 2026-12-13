# ServiceHub agent instructions

## Scope and decisions

- Read the nearest applicable AGENTS.md before editing. The web workspace has its own Next.js instructions. Use the current routes, schemas, migrations, tests, and lockfile to establish behavior. README.md and docs/ describe setup and plans, and some sections reflect earlier phases.
- Make routine, reversible implementation and design decisions within the task. Preserve contracts, authorization, and workflow behavior unless the task changes them. Ask before introducing new product policies, breaking API or data changes, infrastructure changes, or irreversible operations. Record assumptions and verification gaps in the handoff.
- Keep changes scoped. Reuse existing code and dependencies. Add abstractions, dependencies, or cross-workspace changes only where they solve a demonstrated need.

## Architecture and dependencies

- Use npm workspaces from the project root and maintain the root package-lock.json when changing dependencies. Node support is defined by the root engines field (^22.13.0, ^24.3.0, or >=26.0.0). The lockfile resolves Next.js 16.5.0, Expo 58.1.1, React Native 0.88.1, and Prisma 7.8.0. Both apps pin React 19.3.0.
- **apps/web** owns the Next.js App Router admin UI, activation and password reset pages, and REST handlers under src/app/api/v1. Keep Prisma, credentials, provider integrations, and server-only business logic on this side. Extend existing server modules where appropriate and keep request parsing, authorization, and response mapping clear. Follow apps/web/AGENTS.md for version-specific Next.js guidance.
- **apps/mobile** owns Expo Router navigation in app/ and API access, session state, reusable UI, and feature modules in src/. Preserve the customer and provider route layouts and role-based routing. Reuse src/api.ts and TanStack Query for server data, SecureStore for session credentials, and AsyncStorage for onboarding and local photo references. Use Expo-compatible packages and verify native dependency changes against the installed SDK.
- **packages/shared** exposes platform-neutral TypeScript types and Zod 4 schemas for health, auth, profiles, catalog, and booking. Reuse these at request boundaries. Keep browser, React Native, Prisma, and integration-specific code out of the package. Update the API and its callers together when changing a shared contract.
- **PostgreSQL** is accessed via Prisma and the pg adapter. Schema and migration history live in apps/web/prisma. Add a forward migration for schema changes, preserve existing data, and regenerate the Prisma client through the root script. Generated Prisma source is disposable. Docker Compose supplies optional local PostgreSQL 17.

## Project Authentication and Authorization

- Centralize authentication and authorization on the server so web and mobile follow the same access rules. Share role definitions, permission constants, and authentication contracts through `packages/shared` where appropriate. Evaluate changes across the monorepo, including both clients and existing sessions.
- Follow global JWT standards when JWT fits the project's authentication architecture. ServiceHub currently uses scrypt password hashing and opaque, revocable sessions with token hashes stored in PostgreSQL. Keep the admin browser session in an HTTP-only cookie and the mobile bearer token in SecureStore. Treat a JWT migration as a separate, explicitly approved change.
- Maintain RBAC for CUSTOMER, PROVIDER, and ADMIN. Derive permissions from established business rules. Enforce role, ownership, provider approval, account restrictions, and allowed state transitions on the server for applicable reads and writes. Deny restricted operations to deactivated accounts and enforce suspension restrictions wherever a suspension policy is implemented.
- Limit customers to their own bookings and personal resources. Limit providers to managing their own services and assigned bookings. Restrict administrative operations to authorized administrators and reuse `requireAdmin` for protected admin pages and server actions. Public registration supports CUSTOMER and PROVIDER. Provision ADMIN accounts through the workspace script.
- Preserve origin checks, rate limiting, single-use expiring activation and reset tokens, password-reset session revocation, and verified, active account checks.

## Security and data handling

- Keep sensitive responses uncached and preserve bounded request parsing.
- Keep database, Resend, and Cloudinary credentials server-side. Use placeholders in templates, redact secrets and personal data from output, and keep only public configuration under EXPO_PUBLIC_*. Use HTTPS in production, set APP_ORIGIN to the exact browser origin, and configure AUTH_CLIENT_IP_HEADER only for a header overwritten by trusted ingress. Keep email and upload tests isolated from live recipients and assets.

## Business rules to preserve

- Provider applications start as DRAFT, move to PENDING on submission, and are either APPROVED or returned as REJECTED with a reason. Drafts and returned applications can be edited and resubmitted. Pending and approved business details are read-only through the provider flow. Preserve version checks on provider edits and admin review. Approval is saved before Resend delivery is attempted, and mail failure is surfaced separately.
- Only approved providers manage listings and availability. Customer discovery shows published listings from approved, active, verified providers. Preserve fixed categories, whole TZS prices, durations in minutes, and one optional Cloudinary listing cover. The mobile profile photo flow stores photos on the device. The profile API separately supports Cloudinary uploads.
- Availability uses Africa/Dar_es_Salaam, one opening window per day, weekly hours and dated exceptions, 30-minute start increments, and a 30-day booking horizon. Availability changes preserve existing bookings. Customers can hold a slot for up to 15 minutes and confirm without payment. Customers and providers can cancel their own eligible bookings before the start. Providers can complete confirmed appointments after the end.
- Preserve transactional availability and overlap checks, provider and customer row locking, customer-scoped request IDs for retry safety, booking price/name/duration snapshots, and actor-attributed history. Expired holds stop blocking slots immediately. Booking reads and writes persist expiry and history. Preserve restrictive relations that protect booking history.
- Payments, reviews, push notifications, and later admin functions require explicit scope. Navigation and roadmap entries may exist ahead of implementation.

## Coding, skills, and UI

- Use strict TypeScript and existing ESLint and Prettier settings. Validate untrusted input with shared schemas, keep types specific, and handle loading, empty, error, retry, and disabled states where relevant. Preserve backward compatibility for persisted data and existing mobile clients.
- For interface work, use available installed skills by task. Start broad reviews with better-interface. Use better-layout for responsive structure and better-ui for component polish, with better-accessibility, better-colors, better-typography, better-writing, or better-motion when relevant. Read each selected skill before applying it. If a skill is unavailable, continue using the project conventions and report the gap. Adapt browser-specific examples to native components on mobile.
- Make visual decisions within the requested scope. Follow [DESIGN.md](DESIGN.md), the reference image under docs/design, and packages/shared/src/theme/colors.ts for the chocolate and warm-gray design system. Follow [the migration roadmap](docs/design/MIGRATION.md) for phase boundaries and keep in-flight surfaces on their existing theme until their migration phase. Reuse apps/web/src/app/globals.css and apps/web/src/components/ui for web, and apps/mobile/src/theme.ts and apps/mobile/src/ui.tsx for mobile. Preserve native navigation, safe areas, readable feedback, accessible labels, contrast, touch targets, and reduced-motion behavior. Check the affected states at relevant viewport or device sizes.

## Development and verification

- Install from the root. Use npm run dev:web and npm run dev:mobile in separate terminals. For database work on a confirmed development database, use npm run db:validate, npm run db:migrate -w @servicehub/web, and npm run db:generate as applicable. The migration script applies existing migrations. Review new migration SQL before applying it.
- For mobile connectivity, point EXPO_PUBLIC_API_URL at the reachable web server with /api/v1. Use the PC's LAN IP for a physical device or 10.0.2.2 for the standard Android emulator. GET /api/v1/health checks HTTP reachability. Use a development build to verify custom URL schemes and native changes that require it.
- Use npm run format:check, npm run lint, and npm run typecheck as appropriate to scope. npm test runs Vitest in tests/unit and Jest with React Native Testing Library in apps/mobile/tests. npm run test:e2e runs Playwright in tests/e2e against a separate web process on port 3100. npm run build checks the web build and npm run build:mobile exports the Android bundle. Use a device or emulator for native behavior. Verify database-backed concurrency against a disposable PostgreSQL database when changing booking locking or conflicts.
- Add focused regression coverage when existing tests miss meaningful behavior. Report exactly what ran, what failed, and any missing environment or device prerequisites.

## Open decisions for the owner

- Confirm payment gateway and cancellation/refund policy before changing booking confirmation or introducing checkout.
- Confirm whether mobile profile photos should remain device-local or sync through Cloudinary for admin review and cross-device access.
- Confirm supported release targets and app-link strategy. Validate the installed Expo SDK on target devices before release.
- Define role changes, audit retention, and admin management permissions before implementing those roadmap features.
