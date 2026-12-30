# Phase 8 · Notifications and reviews

Payments remain deferred. Confirmation uses the Phase 6 flow.

## Mobile

Customers open Notifications in the tab bar. Providers open Notifications in Dashboard shortcuts. Both receive confirmation, cancellation and completion updates. The inbox refreshes on focus and once a minute while mounted. Each account marks its own entries as read.

A confirmed appointment gets one reminder per person 24 hours before the start. If confirmation is too late for that time, there is no retroactive reminder. Cancellation removes future reminders. The migration also schedules future reminders for existing confirmed bookings.

After completion, the customer can select **Write a review** in Bookings and submit 1–5 stars with an optional comment of up to 1,000 characters. Submission is final. Signed-in customers see provider reviews in service details. Approved providers see their own reviews from Dashboard. The review list omits names and booking IDs. Customers should leave identifying details out of comments.

## Local setup

For a standalone Android test, run `eas build --platform android --profile preview` from `apps/mobile`. Download and install the APK from the finished EAS build. The preview bundles the app and uses `https://servicehub-01.vercel.app/api/v1` without Metro. It shares the Android package with the development build and connects to live ServiceHub data. Use controlled accounts for bookings and notifications.

The Android development profile in `apps/mobile/eas.json` builds an internal APK for `com.zakariasaid.servicehub`. Keep the Firebase Android client file at `apps/mobile/google-services.json`. The FCM v1 service account key belongs in Expo credentials and must stay outside the repository. Keep only public app settings in the mobile environment.

After build approval, run `eas build --platform android --profile development` from `apps/mobile`. Install the APK on a test phone, then run `npm run start -w @servicehub/mobile -- --dev-client` from the repository root. Use a reachable development API ending in `/api/v1`. Open Notifications, enable push alerts, grant permission and confirm registration before testing with an authorized recipient. Expo Go cannot test this flow.

1. Check that the server's database is the intended development database. From the root, run `npm ci`, `npm run db:generate` and `npm run db:migrate -w @servicehub/web` before starting the updated API. The migration adds Review, Notification, DeviceToken and Delivery.
2. Start the web and mobile apps as usual. Inbox and reviews work without an external worker. For push, prepare a new native build with the project's EAS project ID and [Expo push credentials](https://docs.expo.dev/push-notifications/push-notifications-setup/). Choose **Enable push alerts** on the device to request permission. Disable alerts from the same screen. Signing out removes the session registration.
3. Leave `NOTIFICATION_DELIVERY` unset for normal local testing. No scheduled process is installed. To test delivery without contacting external services, use the isolated integration test below.

## Preview updates on Android

Run the following commands from `apps/mobile`. Install a new preview APK once after adding Expo Updates, and again when the native runtime fingerprint changes. Use the existing Android signing key to update the installed app.

1. Build with `eas build --platform android --profile preview`. Install the finished APK on the test device and launch it.
2. Before publishing a compatible change, check `eas channel:view preview` and confirm the preview branch. Keep the EAS preview environment's `EXPO_PUBLIC_API_URL` aligned with the preview build profile. The update command uses the EAS environment.
3. Publish only tested changes using `eas update --platform android --channel preview --environment preview --message "Describe the change"`. This reaches all compatible Android preview installations.
4. Launch the app online and allow time for download. Close it fully and reopen to check the change. Confirm the update and build runtime versions match if the change is missing.

## Scheduled delivery on Vercel with cron-job.org

Use one scheduler per database. This option runs a bounded batch in the web app. The scheduler only needs the production URL and a dedicated secret. Never give it database, Expo or Resend credentials.

1. Generate a unique 64-character random hex value in a password manager. Set it as `CRON_SECRET` in the Vercel **Production** environment. Set `NOTIFICATION_DELIVERY=disabled` initially. Confirm `DATABASE_URL`, `RESEND_API_KEY`, `AUTH_EMAIL_FROM` and `EXPO_ACCESS_TOKEN` are configured there. Deploy the web app. Keep the scheduler secret out of URLs, source control, mobile and preview environments.
2. In [cron-job.org](https://console.cron-job.org/), create a disabled job for `https://YOUR-PRODUCTION-HOST/api/cron/notifications` every minute. Use the final HTTPS domain without redirects. Under Advanced choose POST, leave the body empty, disable redirects and set the custom headers `Authorization: Bearer YOUR_CRON_SECRET` and `X-Notification-Mode: check`. Use the actual secret after the space. Do not enable Basic authentication.
3. Use Test run. Expect HTTP 200 with `{"status":"ready","delivery":"disabled"}`. This checks the secret, configuration and database tables without sending, claiming jobs or validating provider credentials. A 401 indicates an authorization problem, 400 an invalid mode and 503 a disabled run or configuration/database problem. If Vercel intercepts the request, confirm the production domain is reachable.
4. Review pending recipients and devices before switching. Stop the local worker and its watcher. Set `NOTIFICATION_DELIVERY=enabled` in Vercel Production and redeploy. Repeat the check and confirm enabled. Change the mode header to `run`, enable failure alerts and activate the job. Test run in this mode can send real notifications.
5. Monitor job history and Vercel logs. The response reports processed, retrying and failed counts. HTTP 502 indicates a delivery exhausted its retries in that batch. A successful run can include queued retries or pending Expo receipts. The handler stops claiming more work after 12 seconds or 100 jobs. Remaining work waits for another invocation. [cron-job.org closes requests after 30 seconds](https://cron-job.org/en/faq/). A timeout does not prove nothing was sent. Check queue state before retrying.

To pause, disable the schedule. To block all live calls, disable the Vercel delivery flag and redeploy. Rotate the secret in both places if exposed. No Vercel cron configuration is required.

## Worker

For a separate local PostgreSQL instance, set `DATABASE_URL` in the ignored `apps/web/.env.worker` file. Use a PostgreSQL URL with host `127.0.0.1` or `localhost`, a database name and no query or fragment. Run `npm run notifications -w @servicehub/web -- --local --status` to inspect the queue. Local mode takes the database and delivery switch only from that file. It uses the existing web environment for Resend and Expo credentials. Keep `NOTIFICATION_DELIVERY=disabled` until recipients and devices have been approved. This file does not change the web app or Prisma connection.

Run `npm run notifications -w @servicehub/web -- --status` before enabling delivery. This read-only check needs only the database connection. It prints aggregate counts for due events, due jobs, pending attempts, outstanding receipts and failed email and push jobs. Counts can overlap. It returns a nonzero exit code for failed jobs or database errors. Failed jobs remain visible while retained. A zero count does not confirm worker uptime or device receipt.

The web workspace script `npm run notifications -w @servicehub/web` is a foreground polling worker. It refuses to start without `NOTIFICATION_DELIVERY=enabled`, `DATABASE_URL`, `RESEND_API_KEY` and `AUTH_EMAIL_FROM`. Configure `EXPO_ACCESS_TOKEN` server-side if Expo push security is enabled. Enabling this worker sends real messages for queued events in the chosen database. Use only with authorized recipients and devices. The optional `-- --once` runs one batch.

Each pass queues up to 100 due events and attempts up to 100 deliveries. It waits one minute between passes. Resend uses the delivery ID for idempotency. Expo tickets are checked after 15 minutes using [push receipts](https://docs.expo.dev/push-notifications/sending-notifications/). Invalid device registrations are removed. Transient failures retry with backoff for up to five attempts. A failed receipt lookup retries the lookup. A lost response during the initial push can cause a duplicate. Provider acceptance does not guarantee that a person saw the message.

## Isolated verification

Use an empty, migrated, disposable PostgreSQL database named `servicehub_phase8_test` on `127.0.0.1`. Set `PHASE8_TEST_DATABASE_URL` to that database URL and run `npx vitest run --config tests/integration/phase8.config.ts` from the project root. This suite writes fixtures, mocks outbound HTTP and leaves test rows for inspection. Use a fresh database for each run. The worker does not need to be enabled.
