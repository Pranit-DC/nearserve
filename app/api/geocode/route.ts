import { NextResponse } from "next/server";
import { geocodeAddress } from "@/lib/geocoding";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  if (!q.trim()) {
    return NextResponse.json({ results: [] });
  }
  if (q.length > 300) return NextResponse.json({ error: "Address is too long", results: [] }, { status: 400 });
  try {
    const results = await geocodeAddress(q, req.signal);
    return NextResponse.json({ results });
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : "geocode failed";
    console.error("[API /geocode] Error:", errorMessage);
    return NextResponse.json(
      { error: "Address search is unavailable. You can enter your address manually.", results: [] },
      { status: 503 }
    );
  }
}
