import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers.mjs';

test('booking persists the requested appointment, not the creation time', async () => {
  let saved;
  const route = load('app/api/jobs/route.ts', {
    '@/lib/api-auth': { protectCustomerApi: async () => ({ user: { id: 'customer', name: 'Customer' } }) },
    '@/lib/firebase-admin': { adminDb: { collection: name => {
      if (name === 'users') return { doc: () => ({ get: async () => ({ exists: true, data: () => ({ role: 'WORKER' }) }) }) };
      if (name === 'jobs') return { add: async data => { saved = data; return { id: 'job', get: async () => ({ data: () => data }) }; } };
      if (name === 'job_logs') return { add: async () => {} };
      throw new Error(`Unexpected collection ${name}`);
    } } },
    '@/lib/firestore': { COLLECTIONS: { USERS: 'users', JOBS: 'jobs', JOB_LOGS: 'job_logs' }, JobStatus: { PENDING: 'PENDING' }, PaymentStatus: { PENDING: 'PENDING' } },
    '@/lib/razorpay-service': { calculateFees: () => ({ platformFee: 50, workerEarnings: 450 }) },
    '@/lib/notification-service': { notifyWorkerJobCreated: async () => {} },
    '@/lib/push-notification': { sendPushNotification: async () => ({ pushSent: false }) },
    '@/lib/firestore-serialization': { serializeFirestoreData: value => value },
  });
  const datetime = '2027-02-01T10:30:00+05:30';
  const response = await route.POST({ json: async () => ({ workerId: 'worker', description: 'Plumbing', datetime, location: 'Pune', charge: 500 }) });
  assert.equal(response.status, 200);
  assert.equal(saved.time.toDate().getTime(), new Date(datetime).getTime());
  assert.equal(saved.date.toDate().getFullYear(), 2027);
});

test('customers can withdraw only their own pending requests and a stale write cannot cancel a booking', async () => {
  const jobRef = {};
  const version = {};
  const logRef = {};
  const audit = [];
  const notifications = [];
  let status = 'PENDING';
  let userId = 'customer';
  let conflict = false;

  const route = load('app/api/jobs/[id]/route.ts', {
    'next/headers': { cookies: async () => ({ get: () => ({ value: 'session' }) }) },
    '@/lib/firebase-admin': {
      adminAuth: { verifySessionCookie: async () => ({ uid: 'uid' }) },
      adminDb: {
        collection(name) {
          if (name === 'users') return {
            where: () => ({ limit: () => ({ get: async () => ({
              empty: false, docs: [{ id: userId, data: () => ({ role: 'CUSTOMER' }) }],
            }) }) }),
            doc: () => ({ get: async () => ({ exists: false }) }),
          };
          if (name === 'jobs') return { doc: () => ({ get: async () => ({
            id: 'job', ref: jobRef, updateTime: version, exists: true,
            data: () => ({ status, customerId: 'customer', workerId: 'worker', description: 'Fix a tap' }),
          }) }) };
          if (name === 'job_logs') return { doc: () => logRef };
          throw new Error(`Unexpected collection ${name}`);
        },
        batch() {
          let update;
          let entry;
          return {
            update(ref, data, precondition) {
              assert.equal(ref, jobRef);
              assert.equal(precondition.lastUpdateTime, version);
              update = data;
            },
            create(ref, data) {
              assert.equal(ref, logRef);
              entry = data;
            },
            async commit() {
              if (conflict) throw Object.assign(new Error('Stale job version'), { code: 9 });
              status = update.status;
              audit.push(entry);
            },
          };
        },
      },
    },
    '@/lib/firestore': { COLLECTIONS: { USERS: 'users', JOBS: 'jobs', JOB_LOGS: 'job_logs' } },
    '@/lib/razorpay-service': {},
    '@/lib/notification-service': { createNotification: async data => notifications.push(data) },
    '@/lib/push-notification': {},
  });
  const cancel = () => route.PATCH(
    { json: async () => ({ action: 'CANCEL' }) },
    { params: Promise.resolve({ id: 'job' }) },
  );

  userId = 'other-customer';
  assert.equal((await cancel()).status, 403);
  userId = 'customer';
  status = 'ACCEPTED';
  assert.equal((await cancel()).status, 409);
  status = 'PENDING';
  conflict = true;
  assert.equal((await cancel()).status, 409);
  assert.equal(status, 'PENDING');
  assert.deepEqual(audit, []);
  assert.deepEqual(notifications, []);

  conflict = false;
  assert.equal((await cancel()).status, 200);
  assert.equal(status, 'CANCELLED');
  assert.equal(audit[0].fromStatus, 'PENDING');
  assert.equal(audit[0].toStatus, 'CANCELLED');
  assert.equal(notifications[0].userId, 'worker');
});
