import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers.mjs';
import { withIndexFallback } from '../lib/dashboard-aggregate.ts';

for (const role of ['customer', 'worker']) {
  test(role + ' stats survive a missing composite index', async () => {
    const records = {jobs: [{status:'PENDING'}, {status:'ACCEPTED'}, {status:'COMPLETED', charge:125}], reviews:[{rating:3},{rating:5}]};
    const db = { collection(name) {
      return { where(field, op, uid) {
        assert.equal(field, role + 'Id');
        assert.equal(uid, 'test-account');
        const query = {
          where: () => query, count: () => query, aggregate: () => query,
          get: async () => { throw Object.assign(new Error('The query requires an index'), {code:9}); },
          select: () => ({ get: async () => ({size:records[name].length, docs:records[name].map(row => ({get:key => row[key]}))}) }),
        };
        return query;
      }};
    }};
    const protect = role === 'customer' ? 'protectCustomerApi' : 'protectWorkerApi';
    const { GET } = load(`app/api/${role}/dashboard-stats/route.ts`, {
      '@/lib/dashboard-aggregate':{withIndexFallback},
      '@/lib/firebase-admin':{adminDb:db,COLLECTIONS:{JOBS:'jobs',REVIEWS:'reviews'}},
      '@/lib/api-auth':{[protect]:async () => ({user:{id:'test-account'}})},
    });
    const response = await GET(new Request('http://localhost'));
    assert.equal(response.status,200);
    assert.deepEqual(await response.json(),role === 'customer'
      ? {activeBookings:2,completedJobs:1,avgRating:4}
      : {activeJobs:1,completedJobs:1,totalEarnings:125,pendingJobs:1});
  });
}
