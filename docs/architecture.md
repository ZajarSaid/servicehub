# ServiceHub requirements and architecture

## Scope

| Role | Responsibilities |
| --- | --- |
| Customer | Activate account, browse and search services, book, pay, manage bookings, and review completed appointments. |
| Provider | Activate account, submit a business for approval, publish services after approval, manage availability and appointments, and view earnings and reviews. |
| Administrator | Manage roles and account status, approve providers, manage categories, monitor bookings and payments, and review reports and audit records. |

The initial design uses one account role and one appointment at a time per provider. The proposed launch defaults are Tanzania, TZS, and Africa/Dar_es_Salaam. Additional staff calendars, role switching, and marketplace payouts require their own design.

## System boundaries

- apps/mobile holds Expo Router navigation, React Native screens, TanStack Query server state, and the public API URL. Use SecureStore for session credentials and AsyncStorage for introductory onboarding state when implemented. Use Zustand for shared local state when needed.
- apps/web holds the Next.js admin UI and versioned /api/v1 Route Handlers. Route Handlers validate requests and pass control to authorization and business services. Prisma and PostgreSQL are server-side.
- packages/shared holds platform-neutral schemas, types, and design tokens. Database credentials and integration secrets belong on the server.
- External integrations are Cloudinary for images, Resend for email, Expo Notifications for push, and a payment simulator followed by a gateway sandbox.

## Workflows

- First launch shows three introduction screens. Registration sends a verification link. The activation page verifies the email and directs the user to sign in, with an app handoff where available.
- Use opaque, revocable sessions with hashed tokens stored server-side. Use an HTTP-only web cookie with CSRF protection for writes and a mobile bearer credential stored in SecureStore. Activation and reset tokens are single-use and expire. Deactivation and password reset revoke sessions.
- A provider submits business details and waits for administrative approval. Approved providers configure services and availability before publishing. Denied submissions include a reason.
- The customer checks availability, places a timed hold, and checks out at the server-calculated price. Verified payment confirms an active hold. Failed attempts may be retried during the hold. Late payment against an expired booking is recorded for reconciliation.
- The assigned provider can complete a confirmed appointment. The owning customer can then review it once. Booking transitions and important admin actions retain actor attribution and timestamps.

## Data design

```mermaid
erDiagram
    User ||--o{ Session : has
    User ||--o{ VerificationToken : receives
    User ||--o| CustomerProfile : owns
    User ||--o| ProviderProfile : owns
    User ||--o{ DeviceToken : registers
    User ||--o{ Notification : receives
    User o|--o{ AuditLog : acts
    User o|--o{ BookingStatusHistory : acts
    Category ||--o{ Service : classifies
    ProviderProfile ||--o{ Service : offers
    ProviderProfile ||--o{ Availability : defines
    ProviderProfile ||--o{ Booking : fulfills
    Service ||--o{ ServiceImage : displays
    Service ||--o{ Booking : reserves
    CustomerProfile ||--o{ Booking : places
    Booking ||--o{ BookingStatusHistory : records
    Booking ||--o{ Payment : has
    Booking ||--o| Review : permits
    Payment o|--o{ PaymentEvent : reconciles
```

- Store UTC appointment instants and the provider's IANA timezone. Store weekly hours and dated exceptions. Snapshot service name, duration, price in minor units, and currency on the booking.
- Serialize booking writes with PostgreSQL row locks for the customer and provider. Check for overlapping active bookings inside the same transaction using half-open time ranges.
- Expired holds stop blocking slots at the deadline. Booking reads and writes persist expired statuses and their history. Booking creation and status changes are transactional.
- Use unique normalized emails, profile user IDs, token hashes, gateway references, gateway event IDs, and review booking IDs. Index provider schedules, booking history, pending expirations, search filters, inboxes, and audit lookups.
- Preserve booking, payment, and audit history through restrictive deletion policies, account deactivation, and service archiving.

## API contracts

All paths are relative to /api/v1. List endpoints use pagination and resource-specific filters. Writes use Zod validation, role and ownership checks, and a consistent error body. A slot or transition conflict returns 409.

| Area | Design |
| --- | --- |
| Foundation | GET /health reports HTTP service availability. |
| Auth | POST /auth/register, /auth/activate, /auth/resend-activation, /auth/login, /auth/logout, /auth/forgot-password, /auth/reset-password. GET /auth/session returns the current session user and role. |
| Profiles and catalog | GET/PATCH /profile reads or updates the signed-in mobile account. Provider updates include the submit flag. Admin review is available at /admin/providers. Phase 5 serves discovery via GET /services with optional search, category, page, or id. Approved providers list their own services with GET /services?mine=1 and create or edit listings with POST /services and PATCH /services with the listing ID. The initial catalog uses fixed categories and one optional listing cover image. |
| Availability and booking | GET/PUT /availability manages provider hours. GET /bookings lists bookings, or returns slots with serviceId and date. POST /bookings holds a slot with serviceId, startsAt and requestId. PATCH /bookings confirms, cancels or completes a booking by ID. |
| Payments | GET/POST /bookings/{id}/payments, POST /webhooks/payments/{gateway}, and GET /provider/earnings. Verify and deduplicate gateway events before updating payment or booking state. |
| Notifications and reviews | GET /notifications, PATCH /notifications/{id}, POST /device-tokens, DELETE /device-tokens/{id}, POST /bookings/{id}/review, and GET /providers/{id}/reviews. |
| Admin | Scoped operations under /admin for dashboard, users, provider approvals, categories, bookings, payments, reports, and audit logs. |

## Navigation and design system

- Customer mobile tabs are Home, Explore, Bookings, Notifications, and Profile. Nested screens cover welcome and authentication, service details, provider profiles, slots, checkout, booking details and cancellation, reviews, and profile editing.
- Provider tabs are Dashboard, Services, Appointments, Earnings, and Profile. Nested screens cover onboarding, approval status, service editing, availability, appointment details, reviews, and notifications.
- Admin uses a responsive sidebar with sign-in, dashboard, users and roles, provider approvals, categories, bookings, payments, reports, and audit history. Add search, filters, pagination, statistics cards, and charts as the corresponding features are implemented.
- Use Inter, an 8-point spacing grid, 12–16 px card radii, and 48 dp mobile touch targets. Primary is #4F46E5, accent #818CF8, background #F8FAFC, text #0F172A, success #16A34A, and error #DC2626. Pair feedback colors with text or icons and respect reduced-motion preferences.
- Use reusable components for forms, navigation, cards, alerts, loading, empty states, and feedback.

## Open decisions

The initial hold is proposed at 15 minutes. Set cancellation and refund rules before implementing confirmed booking cancellation. Select the sandbox gateway after confirming launch market and payment methods. Verify scheduler and database extension support before the booking phase. Set first-admin provisioning, role-change eligibility, and audit retention before enabling admin actions. Confirm the email domain, app links, and EAS credentials before integration testing.




