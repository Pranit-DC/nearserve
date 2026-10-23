import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers.mjs';

function request({ bearer, session } = {}) {
  return { headers: new Headers(bearer ? { authorization: `Bearer ${bearer}` } : {}), cookies: { get: () => session ? { value: session } : undefined } };
}
function protection(claims) {
  return load('lib/api-auth.ts', {
    './firebase-admin': {
      adminAuth: {
        verifyIdToken: async () => { if (claims instanceof Error) throw claims; return claims; },
        verifySessionCookie: async () => { if (claims instanceof Error) throw claims; return claims; },
      },
    },
    './firestore': { COLLECTIONS: { USERS: 'users' } },
  }).protectAdminApi;
}
test('administrative APIs reject anonymous, ordinary and expired sessions', async () => {
  assert.equal((await protection({ admin: true })(request())).status, 401);
  assert.equal((await protection({ uid: 'customer' })(request({ session: 'session' }))).status, 403);
  assert.equal((await protection(new Error('expired'))(request({ bearer: 'expired' }))).status, 401);
});
test('only the boolean administrator claim enables administrative calls', async () => {
  assert.equal((await protection({ admin: 'true' })(request({ bearer: 'token' }))).status, 403);
  assert.equal(await protection({ admin: true })(request({ bearer: 'token' })), null);
  assert.equal(await protection({ admin: true })(request({ session: 'session' })), null);
});
test('notification read updates cannot target another user', async () => {
  let written = false;
  const route = load('app/api/notifications/mark-read/route.ts', {
    '@/lib/api-auth': { protectApiRoute: async () => ({ user: { id: 'customer' } }) },
    '@/lib/firebase-admin': { adminDb: { collection: () => ({ doc: () => ({ get: async () => ({ exists: true, data: () => ({ userId: 'someone-else' }) }) }) }) } },
    '@/lib/notification-service': { markNotificationAsRead: async () => { written = true; return { success: true }; } },
  });
  const response = await route.POST({ json: async () => ({ notificationId: 'private-notification' }) });
  assert.equal(response.status, 404);
  assert.equal(written, false);
});
test('FCM registration cannot replace another user’s device token', async () => {
  const route = load('app/api/fcm/subscribe/route.ts', {
    '@/lib/api-auth': { protectApiRoute: async () => ({ user: { id: 'customer' } }) },
    '@/lib/firebase-admin': {},
    '@/lib/firestore': { COLLECTIONS: {} },
  });
  const response = await route.POST({ json: async () => ({ userId: 'someone-else', fcmToken: 'device' }) });
  assert.equal(response.status, 403);
});
