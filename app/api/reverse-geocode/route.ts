import { NextResponse } from "next/server";
import { reverseGeocodeAddress } from "@/lib/geocoding";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat") || NaN);
  const lng = Number(searchParams.get("lng") || NaN);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    console.error("[API /reverse-geocode] Invalid coordinates:", { lat, lng });
    return NextResponse.json({ error: "lat/lng required" }, { status: 400 });
  }
  try {
    const result = await reverseGeocodeAddress(lat, lng, req.signal);
    return NextResponse.json({ result });
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : "reverse geocode failed";
    console.error("[API /reverse-geocode] Error:", errorMessage);
    return NextResponse.json(
      { error: "Address lookup is unavailable. You can enter your address manually." },
      { status: 503 }
    );
  }
}
