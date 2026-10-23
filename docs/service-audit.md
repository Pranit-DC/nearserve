# Service audit — 23 October 2026

## Scope and architecture

NearServe is a Next.js 15 application with Firebase Authentication and server-created session cookies. API routes use the Firebase Admin SDK to manage Firestore records. Browser Firestore listeners refresh jobs, notifications, and public updates. Google Geocoding provides address lookup, Cloudinary handles image uploads, and Razorpay handles checkout. There is an optional Firebase Functions project and an existing Gemini chat integration.

The repository was clean on `main` before this work. Changes are isolated on `maintenance/service-reliability`.

## Corrections

- Location errors now appear beside the address field. Lookup stays in progress until the address is resolved, handles blocked permissions and timeouts, cancels stale requests, and accepts coordinates containing zero. Form updates run in effects instead of during rendering. Manual address edits clear stale coordinates.
- Address autocomplete cancels outdated requests, reports service failures, has unique option IDs and keyboard focus state, and avoids immediately searching again after a selection.
- Both onboarding forms fit the address/location controls on small screens. Worker address validation is explicitly registered. Customer onboarding now saves collected coordinates as well.
- The geocoding server key is documented under its actual name, `GOOGLE_MAPS_API_KEY`. Provider requests have a time limit, invalid coordinate ranges return 400, and unavailable services return 503.
- Booking creation now persists the requested schedule instead of server timestamps.
- Production payment verification no longer accepts test-order prefixes or silently enables simulated checkout when credentials are absent. Simulation requires explicit development configuration.
- Worker search returns an explicit public profile field list and uses exact coordinates only on the server for distance calculation. Worker pages no longer display Aadhaar numbers.
- Notification sending, broadcasts, live-content management, and optional HTTP Functions require a trusted Firebase administrator claim. Token registration and notification-read updates enforce ownership. Production debug endpoints return 404.
- Firestore client writes to marketplace records are denied so clients cannot bypass server validation. Private profile, job, notification and token reads are restricted. Related job names are loaded through the authenticated APIs instead of reading other users' private documents.
- Firebase Admin initialization is shared across notification routes. The shared browser data module no longer imports the server Admin SDK. The messaging worker reads public deployment configuration rather than a fixed project configuration.
- Sign-in reports session creation failures, and the sign-in form restricts return destinations to local paths.
- Unused dependencies were removed, compatible dependency security updates were applied, and reproducible configuration/type/test commands were added.

## Verification boundaries

The public site at https://nearserve.vercel.app/ was inspected. Its landing page and pricing page rendered; Get Started redirected to sign-in, and Forgot password led to a confirmed 404. No `.env.local` or test-account access was available. The owner requested that work continue without credentials. External availability is **not verified** for any service below.

| Area | Local evidence | Still required |
| --- | --- | --- |
| Authentication/session | Static flow review; session response handling improved | Email/Google/phone sign-in, reload, session expiry, reset and sign-out with test accounts |
| Worker/customer onboarding | Location/form fixes; coordinate persistence reviewed | Complete both profiles against a test database |
| Address lookup | Regression tests with provider doubles | Valid Geocoding key, billing/API restrictions, browser/device permission checks |
| Worker search/profile | Public field allowlist and Aadhaar display removed | Search/filter/distance checks using seeded test workers |
| Bookings | Requested appointment regression test | Create, accept, start, finish and cancel through both roles |
| Payments/earnings | Signature, production bypass and fee regression tests | Razorpay test checkout, failed/cancelled checkout, retries and ledger reconciliation |
| Reviews | Ownership/completed-job checks reviewed | Review submission, duplicate attempts and displayed aggregates |
| Uploads/portfolio | Configuration names and existing authenticated route reviewed | Upload, limits and error cases using Cloudinary test assets |
| Push/in-app notifications | Authorization/ownership regression tests; service-worker configuration fixed | VAPID setup, foreground/background delivery and multiple devices |
| Live content | Administrative CRUD rewritten using server Firestore SDK | Administrator CRUD and client updates |
| Optional Functions | TypeScript build | Emulator/provider delivery and deployment verification |
| Existing chat assistant | Existing route/configuration reviewed | Configured provider/model connectivity |
| Subscription/usage endpoints | Source intentionally returns 404 | No activation planned |

`npm run build` compiles the application and checks types, then fails during page data collection because Firebase configuration is absent (`auth/invalid-api-key`). This is a configuration blocker, not a successful full build. Lint still reports legacy warnings; these have not been hidden by changing rules. Browser and visual verification of authenticated pages remains outstanding.

## Owner setup and release checks

1. Copy `.env.example` to `.env.local` and fill it from the current service dashboards. Run `npm run check-config`. Keep secret values out of chat and Git.
2. Supply the current deployed URL and test customer/worker access for the end-to-end audit. Prefer test Firebase/Cloudinary/Razorpay resources to production customer records.
3. Enable the Geocoding API and configure its key, billing and restrictions. Test location over HTTPS with permission allowed, denied and device location unavailable.
4. Review and deploy the application and Firestore rules together after staging tests. The rules use database user IDs mapped to Firebase UIDs, matching the stored schema. Raw notification/admin integrations now need a Firebase `admin: true` claim; anonymous token storage is retired.
5. Configure the same environment variables in the hosting project. Verify Firebase authorized domains, Cloudinary credentials, Razorpay test mode/keys, VAPID certificates, and the public HTTPS app URL.
6. Exercise the complete customer-to-worker booking and payment lifecycle on mobile and desktop. Confirm job timestamps, totals, failure recovery, notification delivery, private fields and account isolation.
7. Review outstanding dependency advisories before release. Firebase Admin 14 removes legacy namespace imports; upgrading it requires a deliberate migration rather than a forced audit fix. See the [official release notes](https://firebase.google.com/support/release-notes/admin/node).

## Local verification results

- TypeScript: passes after restoring the locked dependencies and correcting server timestamp typing.
- ESLint: 0 errors; 309 existing and remaining warnings, down from the initial 320.
- Regression tests: 14 passing (authorization/ownership, booking schedule, payments, geocoding).
- Firestore emulator: 4 passing integration tests, using the demo project `demo-nearserve-audit`; no production database access. These tests require `FIRESTORE_EMULATOR_HOST` and a `GCLOUD_PROJECT` beginning with `demo-`. Run `node --test tests/firestore-rules.integration.mjs` inside `firebase emulators:exec` with those settings.
- Local HTTP checks: empty address search returns an empty result; invalid latitude returns 400; unconfigured lookup returns 503; the new recovery page renders with HTTP 200 using fake public demo configuration. This does not verify password-reset email delivery.
- Production dependency audit: 32 advisories initially (6 critical); 14 remain after compatible fixes (0 critical, 5 high, 9 moderate). Remaining high advisories involve Firebase's gRPC dependency chain and PostCSS bundled with Next.js. No forced dependency downgrade or major migration was applied.
- Production build: compilation/type checking reached page collection, then missing Firebase configuration blocked completion. Public and authenticated visual verification of local changes is still limited by configuration; the deployed site does not yet include these commits.

Additional public UI corrections include the missing password recovery page, keyboard-accessible mobile navigation, a responsive footer with the current year, removal of template testimonials and unsubstantiated adoption/verification claims, pricing that matches implemented fees, and a shared help center that removes placeholder contact details, subscription upgrades and automatic payout claims. Continuous integration runs lint, types, regression tests and the optional Functions build without requiring service secrets.

No deployment, push, live payment, or production data mutation was performed.
