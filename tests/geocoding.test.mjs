import assert from 'node:assert/strict';
import { test } from 'node:test';
process.env.OSM_GEOCODER_URL = 'https://test.example/photon';
const { geocodeAddress, reverseGeocodeAddress } = await import('../lib/geocoding.ts');
const result = {
  geometry: { coordinates: [73.85, 18.52] },
  properties: { name: 'Pune', city: 'Pune', state: 'Maharashtra', country: 'India', countrycode: 'in' },
};
test('address lookup maps provider fields and reuses cached results', async t => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls++;
    assert.equal(new URL(url).pathname, '/photon/api/');
    assert.equal(new URL(url).searchParams.get('q'), 'Pune');
    assert.ok(options.signal instanceof AbortSignal);
    return Response.json({ features: [result] });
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
test('identical suggestions appear once while distinct locations keep provider order', async t => {
  const otherLocation = { ...result, geometry: { coordinates: [73.9, 18.6] } };
  t.mock.method(globalThis, 'fetch', async () => Response.json({
    features: [result, { ...result }, otherLocation],
  }));
  const matches = await geocodeAddress('Duplicate airport');
  assert.deepEqual(matches.map(match => match.coords), [
    { lat: 18.52, lng: 73.85 },
    { lat: 18.6, lng: 73.9 },
  ]);
});
test('no address match returns null', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ features: [] }));
  assert.equal(await reverseGeocodeAddress(21, 71), null);
});
test('provider HTTP failure cannot be reported as success', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
  await assert.rejects(reverseGeocodeAddress(22, 72));
});
