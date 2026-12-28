# Phase 8 · Notifications and reviews

Payments remain deferred. Confirmation uses the Phase 6 flow.

## Mobile

Customers open Notifications in the tab bar. Providers open Notifications in Dashboard shortcuts. Both receive confirmation, cancellation and completion updates. The inbox refreshes on focus and once a minute while mounted. Each account marks its own entries as read.

A confirmed appointment gets one reminder per person 24 hours before the start. If confirmation is too late for that time, there is no retroactive reminder. Cancellation removes future reminders. The migration also schedules future reminders for existing confirmed bookings.

After completion, the customer can select **Write a review** in Bookings and submit 1–5 stars with an optional comment of up to 1,000 characters. Submission is final. Signed-in customers see provider reviews in service details. Approved providers see their own reviews from Dashboard. The review list omits names and booking IDs. Customers should leave identifying details out of comments.

## Local setup

1. Check that the server's database is the intended development database. From the root, run `npm ci`, `npm run db:generate` and `npm run db:migrate -w @servicehub/web` before starting the updated API. The migration adds Review, Notification, DeviceToken and Delivery.
2. Start the web and mobile apps as usual. Inbox and reviews work without an external worker. For push, prepare a new native build with the project's EAS project ID and [Expo push credentials](https://docs.expo.dev/push-notifications/push-notifications-setup/). Choose **Enable push alerts** on the device to request permission. Disable alerts from the same screen. Signing out removes the session registration.
3. Leave `NOTIFICATION_DELIVERY` unset for normal local testing. No scheduled process is installed. To test delivery without contacting external services, use the isolated integration test below.

## Worker

The web workspace script `npm run notifications -w @servicehub/web` is a foreground polling worker. It refuses to start without `NOTIFICATION_DELIVERY=enabled`, `DATABASE_URL`, `RESEND_API_KEY` and `AUTH_EMAIL_FROM`. Configure `EXPO_ACCESS_TOKEN` server-side if Expo push security is enabled. Enabling this worker sends real messages for queued events in the chosen database. Use only with authorized recipients and devices. The optional `-- --once` runs one batch.

Each pass queues up to 100 due events and attempts up to 100 deliveries. It waits one minute between passes. Resend uses the delivery ID for idempotency. Expo tickets are checked after 15 minutes using [push receipts](https://docs.expo.dev/push-notifications/sending-notifications/). Invalid device registrations are removed. Transient failures retry with backoff for up to five attempts. A failed receipt lookup retries the lookup. A lost response during the initial push can cause a duplicate. Provider acceptance does not guarantee that a person saw the message.

## Isolated verification

Use an empty, migrated, disposable PostgreSQL database named `servicehub_phase8_test` on `127.0.0.1`. Set `PHASE8_TEST_DATABASE_URL` to that database URL and run `npx vitest run --config tests/integration/phase8.config.ts` from the project root. This suite writes fixtures, mocks outbound HTTP and leaves test rows for inspection. Use a fresh database for each run. The worker does not need to be enabled.
