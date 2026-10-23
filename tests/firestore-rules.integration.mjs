import assert from 'node:assert/strict';
import { before, test } from 'node:test';

if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.GCLOUD_PROJECT?.startsWith('demo-')) {
  throw new Error('Run only against a demo project in the Firestore emulator.');
}
const base = `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${process.env.GCLOUD_PROJECT}/databases/(default)/documents`;
function token(uid) {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode({ sub: uid, user_id: uid, aud: process.env.GCLOUD_PROJECT, iss: `https://securetoken.google.com/${process.env.GCLOUD_PROJECT}`, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600, firebase: { sign_in_provider: 'custom', identities: {} } })}.`;
}
async function access(path, uid, method = 'GET', fields) {
  return fetch(`${base}/${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(uid ? { Authorization: `Bearer ${uid === 'owner' ? 'owner' : token(uid)}` } : {}) },
    ...(fields ? { body: JSON.stringify({ fields: Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, { stringValue: value }])) }) } : {}),
  });
}
before(async () => {
  for (const [path, fields] of Object.entries({
    'users/customer-db': { firebaseUid: 'customer-auth', name: 'Customer' },
    'users/worker-db': { firebaseUid: 'worker-auth', name: 'Worker' },
    'notifications/private': { userId: 'customer-db' },
    'worker_profiles/private': { userId: 'worker-db', aadharNumber: 'private' },
    'jobs/assigned': { customerId: 'customer-db', workerId: 'worker-db' },
    'refresh_data_tokens/private': { token: 'private' },
  })) assert.equal((await access(path, 'owner', 'PATCH', fields)).status, 200);
});
test('notifications are readable by their owner only', async () => {
  assert.equal((await access('notifications/private', 'customer-auth')).status, 200);
  assert.equal((await access('notifications/private', 'worker-auth')).status, 403);
  assert.equal((await access('notifications/private')).status, 403);
});
test('worker identity records and device tokens are private', async () => {
  assert.equal((await access('worker_profiles/private', 'worker-auth')).status, 200);
  assert.equal((await access('worker_profiles/private', 'customer-auth')).status, 403);
  assert.equal((await access('refresh_data_tokens/private', 'worker-auth')).status, 403);
});
test('only job participants can read a job', async () => {
  assert.equal((await access('jobs/assigned', 'customer-auth')).status, 200);
  assert.equal((await access('jobs/assigned', 'worker-auth')).status, 200);
  assert.equal((await access('jobs/assigned', 'stranger-auth')).status, 403);
});
test('browser clients cannot change roles, job state, or balances', async () => {
  assert.equal((await access('users/customer-db', 'customer-auth', 'PATCH', { role: 'ADMIN' })).status, 403);
  assert.equal((await access('jobs/assigned', 'customer-auth', 'PATCH', { status: 'COMPLETED' })).status, 403);
  assert.equal((await access('transactions/fake', 'customer-auth', 'PATCH', { userId: 'customer-db' })).status, 403);
});
