# Phase 9 · Admin management

Sign in at `/admin/login` with a provisioned administrator account. The dashboard counts enabled customers and providers, pending applications, discoverable services and confirmed bookings. Each count links to the corresponding list.

## Permissions

- **Users** supports search by name, business, email or account ID and filters by role and access. Administrators can deactivate or reactivate customer and provider accounts with a reason. Roles stay fixed. Administrative accounts cannot be changed here.
- An unexpired hold or a confirmed appointment blocks deactivation for either party. Confirmed appointments remain protected until cancelled or marked complete. Expired holds are recorded in booking history. A successful change revokes every session for the account, including the associated push registrations. Reactivation requires signing in again.
- **Providers** retains the existing application review workflow. **Categories**, **Services**, **Bookings** and **Reviews** are monitoring views. Categories remain fixed. Reviews omit customer and booking identifiers. Booking history includes the status, time and actor role.
- **Reports** covers 7, 30 or 90 calendar days, inclusive of today in Dar es Salaam. Each metric uses the creation date of the corresponding account, booking or review. Booking outcomes use the current status. Completed booking value sums the original prices in TZS. Payments remain deferred.
- **Audit logs** includes booking history, current provider decisions and a paginated **Admin actions** history. Successful deactivations, reactivations, approvals and requests for changes record the administrator, target account, timestamp, reason where applicable and resulting profile version for reviews. Each event commits with its change. Approval email failures do not undo decisions. Names reflect current accounts and IDs identify the original participants.
- Apply the admin audit migration before deploying the new actions. It imports retained provider decisions. Earlier overwritten decisions and access change reasons cannot be recovered. Resubmissions preserve new audit entries. No automatic deletion schedule or role changes are introduced.

## Verification

Run `npm run typecheck`, `npm run lint`, `npm run test:unit` and `npm run build` at the repository root. Run `npm run test:e2e` with the normal Playwright setup to check signed-out redirects.

The signed-in management test requires a fresh disposable database named `servicehub_phase9_test` on `127.0.0.1`. Set both `DATABASE_URL` and `PHASE9_TEST_DATABASE_URL` to its connection URL in the test shell. Apply migrations with `npm run db:migrate -w @servicehub/web`. Set test-only `SERVICEHUB_ADMIN_EMAIL` and `SERVICEHUB_ADMIN_PASSWORD` values and run `npm run auth:create-admin -w @servicehub/web` once. With external delivery disabled, run `npm run test:e2e -- tests/e2e/management.spec.ts --workers=1`. The test adds fixtures and changes their status. Use a fresh test database for each run.
