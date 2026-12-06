import type { GeocodeResult } from "./location";

type Feature = {
  geometry: { coordinates: number[] };
  properties: Partial<Record<"name" | "housenumber" | "street" | "city" | "district" | "state" | "postcode" | "country" | "countrycode" | "type", string>>;
};

const cache = new Map<string, { expires: number; results: GeocodeResult[] }>();

async function lookup(path: string, params: Record<string, string>, signal?: AbortSignal) {
  const base = process.env.OSM_GEOCODER_URL || "https://photon.komoot.io";
  const url = new URL(base.replace(/\/$/, "") + "/" + path);
  url.search = new URLSearchParams(params).toString();
  const key = url.href;
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.results;
  const timeout = AbortSignal.timeout(5000);
  const res = await fetch(key, { cache: "no-store", signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  if (!res.ok) throw new Error("Address lookup is temporarily unavailable");
  const body = await res.json();
  if (!Array.isArray(body.features)) throw new Error("Invalid geocoder response");
  const seen = new Set<string>();
  const results = (body.features as Feature[]).flatMap(feature => {
    const [lng, lat] = feature.geometry?.coordinates ?? [];
    const p = feature.properties;
    if (!p || !Number.isFinite(lat) || !Number.isFinite(lng)) return [];
    const line1 = [p.housenumber, p.street].filter(Boolean).join(" ") || undefined;
    const city = p.city || (["city", "town", "village"].includes(p.type ?? "") ? p.name : p.district);
    const displayName = [...new Set([p.name, line1, city, p.state, p.postcode, p.country].filter(Boolean))].join(", ");
    const key = JSON.stringify([lat, lng, displayName]);
    if (!displayName || seen.has(key)) return [];
    seen.add(key);
    return [{ coords: {lat, lng}, displayName, address: {line1, city, state:p.state, postalCode:p.postcode, country:p.country, countryCode:p.countrycode?.toUpperCase()}, source:"photon" }];
  }).slice(0, 5);
  if (cache.size >= 512) cache.delete(cache.keys().next().value!);
  cache.set(key, { expires: Date.now() + 600_000, results });
  return results;
}

export async function geocodeAddress(query: string, signal?: AbortSignal) {
  return query.trim() ? lookup("api/", { q: query.trim(), limit: "5" }, signal) : [];
}

export async function reverseGeocodeAddress(lat: number, lon: number, signal?: AbortSignal) {
  const matches = await lookup("reverse/", { lat: lat.toFixed(5), lon: lon.toFixed(5), limit: "1" }, signal);
  return matches[0] ?? null;
}
