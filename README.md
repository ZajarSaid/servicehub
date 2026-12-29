# ServiceHub

Service booking app with an Expo mobile client and a Next.js admin workspace and REST API.

See the [Phase 11 release checklist and API reference](docs/phase-11.md) for deployment preparation and the [Phase 10 verification guide](docs/phase-10.md) for isolated tests.

## Local setup

Requires Node.js 22.13+, 24.3+, or 26+, npm, and access to the npm registry. PostgreSQL is needed for database-backed work. The Phase 2 health endpoint and navigation previews can run without a database.

From the repository root:

```powershell
npm install
if (!(Test-Path apps/web/.env)) { Copy-Item apps/web/.env.example apps/web/.env }
if (!(Test-Path apps/mobile/.env)) { Copy-Item apps/mobile/.env.example apps/mobile/.env }
npm run db:validate
npm run db:generate
npm run dev:web
```

Open http://localhost:3000/admin. The **Check connection** button calls GET /api/v1/health. This checks HTTP connectivity only.

In another terminal, run `npm run dev:mobile`. Use Expo Go for SDK 58 to test the current navigation and API connection preview. A custom development build is needed when testing native changes or app-specific settings such as the servicehub URL scheme. For a physical device, set EXPO_PUBLIC_API_URL in apps/mobile/.env to your computer's reachable LAN address. Use 10.0.2.2 in place of localhost for the standard Android emulator. Keep /api/v1 at the end. Sign in with a provider account to open the provider tabs.

If you have Docker, run `docker compose up -d postgres` to start a local PostgreSQL database, or update the web DATABASE_URL to use an existing local database. The example password is for loopback development. Once the database is running, verify that DATABASE_URL points to the intended local development database. Run `npm run db:migrate -w @servicehub/web` before testing accounts or bookings.

## Expo SDK 58

Expo SDK 58 uses React 19.3 and React Native 0.88. Both workspaces pin React 19.3.0 so the npm workspace can share one React runtime. The mobile app keeps its Expo Router customer and provider tabs, with the same Ionicons loaded at runtime. Existing .env configuration still uses EXPO_PUBLIC_API_URL. Expo now chooses development or production mode from the command, so avoid using NODE_ENV to select an Expo environment.

After installing from the root, check SDK-managed dependency versions from the mobile workspace:

```powershell
Push-Location apps/mobile
npx expo install --fix
npx expo-doctor
Pop-Location
```

If you revisit the migration from SDK 54, Expo recommends validating 55, 56, 57, and 58 individually. The registry was unreachable during this upgrade, so the intermediate installs and final bundle and test checks remain pending. The current Expo Go support is documented on [Expo's download page](https://expo.dev/go). See the [Expo SDK upgrade guide](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/) and [SDK 58 release notes](https://expo.dev/changelog/sdk-58).

## Checks

```powershell
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npm run build:mobile
npx playwright install chromium
npm run test:e2e
```

Use `npm run format` to apply the configured formatter. The Playwright suite starts a separate local web process on port 3100. The mobile build command exports the Android bundle. Native builds are scheduled for the deployment phase.

Phase 3 adds first-launch onboarding, customer and provider authentication, and protected admin access. Booking and payments remain in later phases.

See [requirements and architecture](docs/architecture.md) and the [implementation roadmap](docs/roadmap.md).

## Phase 3 account setup

1. Copy the web and mobile environment templates. Set DATABASE_URL to your ServiceHub development PostgreSQL database. Set APP_ORIGIN to the exact web origin used for browser requests and email links. For phone testing, use an address reachable from the phone.
2. Set RESEND_API_KEY and AUTH_EMAIL_FROM to a verified Resend sender. Activation and reset links open a web form. After completion, open ServiceHub and sign in. The app link uses the ServiceHub scheme in a development build. With Expo Go, return to the app manually.
3. From the repository root, run:

   ```powershell
   npm run db:migrate -w @servicehub/web
   npm run db:generate
   npm run dev:web
   ```

4. Public registration creates customer or provider accounts. To create an administrator, set SERVICEHUB_ADMIN_EMAIL and SERVICEHUB_ADMIN_PASSWORD in your local shell and run npm run auth:create-admin -w @servicehub/web. Use a new email and clear the variables afterward. Sign in at /admin/login.
5. Run npm run dev:mobile. Open the three introductory screens, register, verify the email, then sign in. After sign-in, the account role opens the corresponding tab layout.

For production, use an HTTPS APP_ORIGIN and set AUTH_CLIENT_IP_HEADER to a header your ingress overwrites. Browser sessions use an HTTP-only cookie. Mobile sessions use SecureStore. A password reset revokes existing sessions.

## Phase 4 profiles and provider approval

Apply the profile migration to your ServiceHub development database with `npm run db:migrate -w @servicehub/web`, then restart the web server. The existing accounts start with an empty profile. Customers can save their name and optional phone number from **Profile**. Providers can save a draft from **Profile**, then submit complete business details for review.

Admins review applications at `/admin/providers`. Approve an application or request changes with a reason. Providers can reopen their profile to see the decision, correct a returned application, and resubmit. Applications in review and approved applications are read-only in this phase.

Profile and business photos are optional and saved on the current phone. Select a picture and tap **Use this photo**. AsyncStorage keeps a per-account reference to the photo file in the app documents directory. Photo changes do not need Cloudinary or a database migration. Local photos do not sync to the admin review queue or other devices.

## Phase 5 service catalog

Apply the catalog migration using `npm run db:migrate -w @servicehub/web`, then restart the web server. Sign in as an approved provider and open **Services** to add a listing. Set its category, price in whole Tanzanian shillings, and duration in minutes. Use **Save privately** to keep it out of discovery, or **Publish service** to make it visible. Published listings can be edited or unpublished from the same page.

Sign in as a customer to see recent services on **Home**. Use **Explore** to search by service or business name, filter by category, browse additional pages, and open service details.

Each listing can have one optional cover photo. It uses the Cloudinary credentials configured for Phase 4. Set `CLOUDINARY_SERVICE_FOLDER` to override the default `servicehub/services` folder.

New uploads use Cloudinary dynamic folders by default. Profile photos use `CLOUDINARY_FOLDER` (default `servicehub/profiles`). Both upload types retain the folder prefix in their public IDs. For a legacy fixed-folder environment set `CLOUDINARY_FOLDER_MODE=fixed`. Changing these settings does not move existing images.


## Phase 6 bookings

Apply the booking migration with `npm run db:migrate -w @servicehub/web` and restart the web server. Approved providers set weekly hours and dated exceptions in **Appointments → Manage availability**. The schedule uses Dar es Salaam time, one opening window per day, and offered start times every 30 minutes for the next 30 days. Changing hours leaves existing bookings intact.

Customers open a published service in **Explore**, choose an appointment, and hold the time for up to 15 minutes. Confirm the hold from **Bookings**. Customers and providers can cancel before the appointment starts, and providers can mark confirmed appointments complete after the scheduled end. Phase 6 confirmation does not collect payment.

Expired holds release their time immediately for availability and conflict checks. Booking reads and writes mark expired rows and record history. PostgreSQL row locks serialize bookings that share a provider or customer. Booking creation rechecks current availability, preserves the listing price and duration, and supports retrying the same reservation request.
