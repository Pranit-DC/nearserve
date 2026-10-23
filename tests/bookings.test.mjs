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
