# ServiceHub design migration

## Phase 1 baseline

Phase 1 is the source audit and documentation. The reference is [serviceHub-design-reference.png](serviceHub-design-reference.png). [DESIGN.md](../../DESIGN.md) specifies the target and [colors.ts](../../packages/shared/src/theme/colors.ts) supplies the palette. The audit began on branch `feature/chocolate-design-system` with an existing edit to `apps/mobile/.env.example`.

| Surface                          | Implementation at the start of the migration                                                                                                                                                                                                                                                                                                                                                 |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shared palette                   | `packages/shared/src/theme/colors.ts` contains the new palette. The package export map does not expose it and production UI has no established integration.                                                                                                                                                                                                                                  |
| Web foundation                   | `apps/web/src/app/layout.tsx` loads Inter and `globals.css`. Tailwind imports the CSS and maps root custom properties through `@theme inline`. The indigo/slate root and scoped green `.admin-theme` are CSS-driven. A provider layer is unnecessary.                                                                                                                                        |
| Web component and route styles   | `components/ui/button.tsx` uses semantic variables, while `components/auth-form.tsx` mixes semantic and direct indigo, emerald and slate utilities. Protected layout, navigation, logout, provider review and dashboard also contain direct utilities. A variable change alone would leave old colors visible. Web has no native equivalent of a centralized field primitive today.          |
| Web layout and motion            | Auth already has a responsive split and protected admin has a desktop sidebar. Keep their layout mechanisms. Replace dark brand surfaces and the green dashboard hero in their owning phases. Preserve CSS reduced-motion handling in `globals.css`.                                                                                                                                         |
| Mobile foundation and navigation | `src/theme.ts` owns the green/cream local palette, card geometry and stack/tab appearance. `app/_layout.tsx` loads Inter and owns session-based guards. Customer and provider layouts use Expo Router Tabs and Ionicons. Reuse theme objects, native StyleSheet and tab options.                                                                                                             |
| Mobile components and features   | `src/auth-ui.tsx` supplies the auth shell, fields, password visibility, actions and feedback. `src/ui.tsx` supplies screen, heading and state components. Font sizes and spacing are spread through components. Auth, catalog, profile and general UI have local color literals and status treatments to reconcile.                                                                          |
| Screen and content gaps          | Web admin has provider review and API health. Mobile provider dashboard links to the business profile. Mobile register is a mode in `app/sign-in.tsx`; the web auth form serves admin login and account recovery flows. Mobile onboarding has three steps with Continue, Back and Get started. Fit the reference styling around those capabilities and preserve the content and transitions. |
| Surrounding templates            | `apps/web/src/server/auth/mail.ts` has literal colors for outbound email. Email templates sit outside the app UI migration.                                                                                                                                                                                                                                                                  |

## Implementation approach

Expose the existing palette as a narrow shared package subpath such as `@servicehub/shared/theme/colors`. Keep it platform-neutral. On web, map it at the root layout to namespaced CSS custom properties available on first render, then use global semantic variables and existing Tailwind utilities. Read the installed Next.js guide before choosing the delivery mechanism. Root server-rendered custom properties avoid a generator and client theme provider. Keep any temporary legacy values at the existing style boundary until their final consumers migrate.

On mobile, map the same palette through `src/theme.ts` and update its existing navigation and layout exports. Put derived washes, readable foregrounds and control boundaries in the platform theme boundary. Reuse existing Inter, icons and UI components. Standardize repeated spacing and text roles locally as consumers migrate. Implement dots as a CSS radial gradient on web and test a small repeatable transparent tile on native. Verify native coverage and performance before using the tile broadly. Add a new dependency only if the current platform tools cannot satisfy a demonstrated need.

## Phases and exit checks

| Phase                          | Work and likely files                                                                                                                                                                                                                                                                               | Exit check                                                                                                                                                                                                                                                                                         |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Audit and plan              | `DESIGN.md`, this roadmap and root/web `AGENTS.md`.                                                                                                                                                                                                                                                 | Confirm reference, palette, baseline and scope. Review documentation diff for Phase 1 only.                                                                                                                                                                                                        |
| 2. Tokens and primitives       | `packages/shared/package.json`, web root layout, `globals.css`, web button, mobile `src/theme.ts`, `src/ui.tsx` and shared auth primitives as needed. Capture current representative screenshots before visible changes. Wire shared colors and validate one representative instance per primitive. | Both apps resolve the palette. Existing action, focus, error, disabled and navigation roles remain legible. Build web and export Android to verify package resolution.                                                                                                                             |
| 3. Auth and onboarding         | Web `components/auth-form.tsx` and its existing route shells, mobile `app/welcome.tsx`, `app/sign-in.tsx` and `src/auth-ui.tsx`. Apply the Phase 2 dotted foundations to the auth and onboarding layouts and introduce the warm artwork treatment.                                                  | Check sign-in, registration roles, password visibility, keyboard and long errors, activation and reset, onboarding Back and first-run persistence.                                                                                                                                                 |
| 4. Dashboards and navigation   | Web protected admin layout, dashboard, connection check, navigation and logout. Mobile root, customer and provider layouts and home routes. Apply the reference's light shell, compact heading, cards and active indicators.                                                                        | Compare wide and narrow layouts to the reference. Verify active destination cues, existing links, role guards and sign-out. Check native tabs and icons on a device.                                                                                                                               |
| 5. Feature screens and cleanup | Web provider review and secondary admin routes. Mobile explore, catalog, services, booking and appointment screens, schedule editor, notifications, earnings and account/profile. Remove obsolete UI tokens and classes after their last consumers move.                                            | Verify review filters and decisions, service and availability editing, booking states and applicable actions, profile, and empty/loading/error states. Audit remaining literals by semantic role.                                                                                                  |
| 6. Release verification        | Review scope, capture matching screenshots, and run relevant repository checks.                                                                                                                                                                                                                     | Check narrow reflow at 320 CSS px and 200% text zoom plus tablet and desktop sizes. Test Android and iOS safe areas, large text, keyboard and screen-reader labels on available targets. Confirm reduced motion, contrast, focus and long content. Report target coverage and gaps before release. |

## Phase 2 implementation

- Shared palette — `@servicehub/shared/theme/colors` exposes the existing source to both workspaces.
- Web — the root layout supplies semantic CSS variables at first render. Tailwind maps them to existing color utilities and the Inter stack. The connection card and button demonstrate the surface and control treatments. `dotted-canvas` uses a 12px CSS pattern and is applied to the protected admin canvas.
- Mobile — `src/theme.ts` maps palette colors to existing native styles and navigation options and defines spacing, radius and Inter text roles. Shared buttons, fields, cards, badges and headings consume those roles. `DottedBackground` uses a tinted, density-aware repeat tile behind the shared `Screen` and is excluded from touch and accessibility navigation.
- Later phases own auth and onboarding compositions and artwork, the admin sidebar and dashboard hero, and screen-level hardcoded style cleanup. The existing routes and actions carry forward.

### Phase 2 verification

- The Webpack production build passed. The default Turbopack build hit a Windows junction permission error. The generated sign-in HTML contains the shared palette at first render, and the compiled stylesheet contains Inter and the dotted canvas utility.
- The Android export passed and bundled all three tile densities. Workspace type checks, lint with its existing PostCSS warning, all 13 unit tests and both mobile tests passed. The unit suite passed on retry with a longer timeout, and the mobile suite passed on retry after the first registration test timed out.
- Sampled text, control and status color pairs met their contrast targets. Local browser and HTTP access timed out, so the baseline screenshots, live web render and authenticated browser flow remain unverified. Native tile rendering and interaction on a device or emulator remain unverified.

## Phase 3 implementation

- Web sign-in, activation, reset and link-request screens use one responsive authentication layout. A dotted brand panel with decorative warm curves sits beside the form on wider screens and compacts above it on smaller screens. Password fields share a labeled visibility control and the existing button component supplies the submit treatment.
- Mobile sign-in, registration and password recovery use a dotted canvas and a solid, scrollable form card. Password visibility controls have accessible names and registration retains the customer and provider choices.
- Mobile onboarding retains three steps with Continue, Back and Get started. A warm icon illustration and accessible progress markers clarify each step. A failed completion can be retried through the existing session persistence flow.
- Phase 4 covers the dashboards and navigation. Auth endpoints, origin checks, role rules and session storage carry forward.

### Phase 3 verification

- The Webpack production build, workspace type check, Android export and all three mobile tests passed. Lint reported the existing PostCSS configuration warning, and the touched web auth component passed its final lint check. The onboarding regression covers step announcements, Back and retry after a failed save.
- Inspected all five prerendered web auth routes. A fresh browser tab on the configured development origin hydrated the sign-in form and the password visibility control worked. An existing tab reported a mismatch while it held the previous form bundle.
- Browser credential submission, live activation and reset email delivery, and native device rendering and keyboard behavior were outside this verification run.

## Phase 4 implementation

- Web admin now uses a warm light navigation panel with chocolate active links, a keyboard skip link, and compact dashboard content on the dotted canvas. The account footer retains sign-out feedback. Provider review and API health cards use the established actions and avoid adding unsupported dashboard metrics.
- Mobile customer and provider home screens share a dotted page and titled cards. Customer discovery retains recent listings, loading, empty and retry states. The provider dashboard retains the business-profile action. The existing native tab routes and icon pairs use shared navigation colors and keep their native headers and safe areas.
- Phase 5 covers the remaining feature screens and style cleanup.

### Phase 4 verification

- The Webpack production build, Android export, workspace type checks, and all three mobile tests passed. Lint reported the existing PostCSS configuration warning. Compiled web CSS contains the active navigation indicator, dotted canvas, and responsive grid rules.
- The dev server did not respond to this session's HTTP probe. Authenticated navigation, sign-out, visual comparison at narrow and wide viewports, and native tabs on a device remain unverified.

## Phase 5 implementation

- Provider review now uses the shared card, button, form and status treatments. Pending, approved and returned applications retain their text labels and use status-specific badges. Filters, pagination, approval and change requests retain their existing server actions and access checks.
- Secondary admin screens use the same heading and card layout and retain their existing availability messages.
- Mobile catalog, service editing, booking, appointments, availability, notifications and earnings share the dotted page and existing keyboard-aware scroll behavior. Account and business profiles use the same page, with a light identity card. Catalog cards and profile details use the shared type, spacing and color tokens.
- Removed the unused dark profile text token and catalog title style. Replaced the remaining hardcoded utility colors in the admin and auth screens with shared semantic colors. The mobile error ink remains a deliberate high-contrast semantic token.

### Phase 5 verification

- The Webpack build, Android export, workspace type checks, 13 unit tests and all three mobile tests passed. Lint retained the existing PostCSS configuration warning. Formatting and diff checks passed.
- All three web status treatments measured at least 6.77:1 against their fills and were present in production CSS. The provider review form retains both decision values, the existing filters and pagination.

## Phase 6 verification

- Edge verified admin sign-in and sign-out, the development host redirect, origin rejection, and sign-in reflow at 320, 768 and 1440 CSS pixels with normal and doubled root text size. The 320-pixel heading overflow is fixed.
- A disposable PostgreSQL 18 instance with an East Africa time default exercised customer profile persistence, provider review and resubmission, approval with email disabled, service and availability edits, booking snapshots, competing holds, retries, expiry, cancellation, completion and history. These were isolated integration checks. Set `BOOKING_TEST_DATABASE_URL` to a disposable non-UTC PostgreSQL instance for the repeatable timestamp check in `npm run test:unit`.
- Native device verification remains open for safe areas, large text, keyboard behavior, reduced motion and screen-reader navigation on Android and iOS. The Android export and component tests do not cover these checks.

## Verification and rollback

Run root lint and typecheck for code phases. Use `npm run test:mobile` for UI and registration, `npm run test:unit` for contract regressions, and `npm run test:e2e` for admin and activation with the expected test environment. Use `npm run build` and `npm run build:mobile` for bundle verification. Use controlled test accounts and a test API for stateful flows. Check reference screenshots at representative sizes and include occupied, empty, loading, validation and failure states.

Keep changes reviewable by phase and retain existing authentication, authorization, API contracts, database operations and navigation behavior. Keep route-specific styling changes scoped so a phase can be reverted independently within the token foundation. Avoid expanding into new features while matching the reference.

Phase 1 used a source audit and visual inspection of the reference. Live screenshots, browser accessibility checks and native device behavior are verification work for the code phases.
