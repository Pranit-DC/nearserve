import assert from 'node:assert/strict';
import { test } from 'node:test';
process.env.GOOGLE_MAPS_API_KEY = 'unit-test-key';
const { geocodeAddress, reverseGeocodeAddress } = await import('../lib/geocoding.ts');
const result = {
  formatted_address: 'Pune, Maharashtra, India',
  geometry: { location: { lat: 18.52, lng: 73.85 } },
  address_components: [
    { long_name: 'Pune', short_name: 'Pune', types: ['locality'] },
    { long_name: 'Maharashtra', short_name: 'MH', types: ['administrative_area_level_1'] },
    { long_name: 'India', short_name: 'IN', types: ['country'] },
  ],
};
test('address lookup maps provider fields and reuses cached results', async t => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls++;
    assert.equal(new URL(url).searchParams.get('key'), 'unit-test-key');
    assert.ok(options.signal instanceof AbortSignal);
    return Response.json({ status: 'OK', results: [result] });
  });
  const matches = await geocodeAddress('Pune');
  assert.deepEqual(matches[0].coords, { lat: 18.52, lng: 73.85 });
  assert.equal(matches[0].address.city, 'Pune');
  assert.equal(matches[0].address.countryCode, 'IN');
  await geocodeAddress('Pune');
  assert.equal(calls, 1);
});
test('provider denial is an error rather than a successful empty location', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'REQUEST_DENIED' }));
  await assert.rejects(reverseGeocodeAddress(20, 70));
  await assert.rejects(geocodeAddress('Denied address'));
});
test('no address match returns null', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'ZERO_RESULTS', results: [] }));
  assert.equal(await reverseGeocodeAddress(21, 71), null);
});
test('provider HTTP failure cannot be reported as success', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
  await assert.rejects(reverseGeocodeAddress(22, 72));
});
