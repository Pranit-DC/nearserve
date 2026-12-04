# NearServe

NearServe connects customers with local service workers. Customers can discover workers by skill and location, book a service, follow job progress, pay through Razorpay, and leave a review. Workers can create a profile and portfolio, manage assigned jobs, and view earnings.

This project grew from a college project, Rozgaarsetu. It uses Next.js App Router, React, TypeScript, Firebase Authentication, Firestore, Firebase Cloud Messaging, Cloudinary, and Razorpay.

## Run locally

Use Node.js 22.18 or newer. The `.nvmrc` selects Node.js 22.

```bash
git clone https://github.com/Pranit-DC/nearserve.git
cd nearserve
npm ci
cp .env.example .env.local
# Fill in .env.local using your service dashboards.
npm run check-config
npm run dev
```

Open [localhost:3000](http://localhost:3000). Configuration is required before the app can build or authenticate. The configuration check prints missing variable names without printing their values; it does not verify connectivity.

## Service setup

| Service | Configuration | What to verify |
| --- | --- | --- |
| Firebase Authentication | `NEXT_PUBLIC_FIREBASE_*` | Enable the sign-in providers you use and authorize localhost and the deployed domain. |
| Firebase Admin | `FIREBASE_SERVICE_ACCOUNT`, or `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` | Use credentials for the same project as the browser app. Keep these server-only. |
| Firestore | Firebase project, rules, indexes | Deploy the repository rules and indexes after testing them against your data. |
| OpenStreetMap | `OSM_GEOCODER_URL`, `NEXT_PUBLIC_OSM_TILE_URL` | Optional Photon base URL and raster tile template. Configure dedicated services for production traffic. |
| Cloudinary | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Verify an authenticated image upload. |
| Razorpay | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Use Razorpay test credentials for checkout testing. |
| Web push | `NEXT_PUBLIC_FIREBASE_VAPID_KEY`, `NEXT_PUBLIC_APP_URL` | Use your project's Web Push certificate and an HTTPS deployed origin. |
| Existing chat assistant | `GOOGLE_API_KEY` | Optional; verify the configured model in your provider account. |
| Analytics | `NEXT_PUBLIC_GA_ID` | Optional. |

See [.env.example](.env.example) for exact variable names. Local and hosting environment variables must be configured separately. Never commit `.env.local` or service-account keys.

### Location troubleshooting

Before deploying the dashboard changes, deploy the indexes in `firestore.indexes.json` to the target Firebase project and wait for them to become ready. The recent worker and rating queries depend on them.

“Use my location” first asks the browser for coordinates, then calls the server to look up an address. It requires HTTPS (or localhost), device location support, browser permission, and a reachable Photon endpoint. Local development defaults to the public Photon demo and OpenStreetMap tiles. For a large deployment, provision a Photon instance or compatible hosted service and an OSM raster tile service sized for the expected traffic. Set the public tile URL before building. Manual address entry remains available when location or address lookup fails.

### Payment testing

Razorpay test keys use the normal signed checkout flow. Simulated payments require `RAZORPAY_TEST_MODE=true` and development mode (`npm run dev`); production always requires real configured credentials and valid signatures. Missing credentials never approve a payment.

### Notifications and administrative access

Job notifications are sent by the authenticated job and review endpoints. Device registration uses `/api/fcm/subscribe` and can only update the signed-in user's token. Raw send, broadcast, and live-content management endpoints require a Firebase custom claim `admin: true`, assigned through a trusted Admin SDK environment. A profile's role field does not grant this privilege. Old unauthenticated administrative requests will return 401/403.

The messaging service worker loads the deployment's public Firebase configuration from `/api/firebase-config`. Device tokens are stored server-side; anonymous token collection access is disabled.

## Development checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm audit --omit=dev
```

Tests use Node's built-in test runner and SDK doubles. They cover geocoding responses, payment verification, notification ownership, administrative authorization, and booking schedules. They do not prove external service availability. The build requires configured Firebase credentials and access to download Google fonts.

The optional Firebase Functions project is separate:

```bash
npm --prefix functions ci
npm --prefix functions run build
```

It targets Node.js 22, a [supported Firebase runtime](https://firebase.google.com/docs/functions/manage-functions#set_nodejs_version). Its HTTP notification functions require an administrator ID token. Deploying Functions requires the appropriate Firebase project plan; the Next.js job notification flow does not require those Functions.

## Structure

```text
app/                 Pages, API routes, and onboarding server actions
components/          Shared UI and marketplace components
contexts/            Firebase authentication context
hooks/               Location, profile, and real-time subscription hooks
lib/                 Data types and service helpers
functions/           Optional Firebase Cloud Functions
scripts/             Configuration and setup utilities
tests/               Regression tests
firestore.rules      Client database access policy
firestore.indexes.json
```

Main API groups are `/api/auth`, `/api/user`, `/api/customer`, `/api/worker`, `/api/workers`, `/api/jobs`, `/api/reviews`, `/api/upload`, and `/api/notifications`. The `/api/user/subscription` and `/api/user/usage-stats` endpoints deliberately return 404 because those features are disabled.

See [service audit](docs/service-audit.md) for verification results and the remaining deployment checks. Do not interpret a successful build as proof that payment, messaging, or other external services work.

## License

[MIT](LICENSE)
