# Implementation roadmap

| Phase | Scope | Verification |
| --- | --- | --- |
| 1. Architecture | Requirements, workflows, ERD, API, screens, design system, and decisions. | Reviewed before foundation work. |
| 2. Foundation | npm workspaces, Next.js and Expo navigation previews, typed health API, design tokens and reusable components, Prisma/PostgreSQL configuration, environment templates, and test runners. | Install dependencies, then verify lint, formatting, type checks, builds, and smoke tests. |
| 3. Authentication | Splash, introduction, registration, activation, sessions, password reset, role checks, and protected routes. | First launch behavior, expired tokens, revoked sessions, and access by role. |
| 4. Profiles | Customer and provider profiles, business approval, Cloudinary, and role dashboards. | Ownership and approval enforcement. |
| 5. Discovery | Catalog, images, filtering, pagination, and detail screens. | Publication rules and UI states. |
| 6. Bookings | Availability, timed holds, expiry, cancellation, completion, and history. | Concurrent booking requests against PostgreSQL. |
| 7. Payments | Simulated checkout, then sandbox provider, payment retries, webhooks, and reconciliation. | Duplicate events, late payments, and retry safety. |
| 8. Notifications and reviews | In-app, email, push, reminders, and verified customer reviews. | Delivery and review eligibility. |
| 9. Admin | Management screens, reporting, and audit history. | Permissions and recorded actions. |
| 10. Testing | API, authorization, booking concurrency, webhook, mobile, end-to-end, security, and performance checks. | Automated suites and targeted review. |
| 11. Deployment | Hosting, database and environment configuration, Android/iOS builds, and API and setup documentation. | Deployment and device smoke tests after approval. |

## Phase 2 boundaries

The web and mobile previews share the health response schema. The health route demonstrates the API prefix and returns service status without making a database connection. The route and shell establish entry points for later phases. Environment templates cover only the values required in this phase. Phase 3 adds the initial account models and migrations.
