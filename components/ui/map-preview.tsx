"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
const WorkerMap = dynamic(() => import("./worker-map"), { ssr: false });

type Worker = {
  id: string;
  name?: string | null;
  distanceKm?: number | null;
  workerProfile?: {
    latitude?: number | null;
    longitude?: number | null;
    lat?: number | null;
    lng?: number | null;
    name?: string | null;
    category?: string | null;
    jobCategory?: string | null;
    skill?: string | null;
    skills?: string[] | null;
  } | null;
  category?: string | null;
  skill?: string | null;
  lat?: number | null;
  lng?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  location?: {
    lat?: number | null;
    lng?: number | null;
  } | null;
};

function pickLatLng(w: Worker): { lat: number; lng: number } | null {
  if (!w) return null;
  const candidates = [
    { lat: w.lat, lng: w.lng },
    { lat: w.latitude, lng: w.longitude },
    { lat: w.location?.lat, lng: w.location?.lng },
    { lat: w.workerProfile?.latitude, lng: w.workerProfile?.longitude },
    { lat: w.workerProfile?.lat, lng: w.workerProfile?.lng },
  ];
  for (const c of candidates) {
    if (c && typeof c.lat === "number" && typeof c.lng === "number" && Math.abs(c.lat) <= 90 && Math.abs(c.lng) <= 180)
      return { lat: c.lat, lng: c.lng };
  }
  return null;
}


export default function MapPreview({workers, center, zoom = 12, height = 360}: {
  workers: Worker[];
  center?: { lat: number; lng: number } | null;
  zoom?: number;
  height?: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!host.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); observer.disconnect(); }
    }, { rootMargin: "160px" });
    observer.observe(host.current);
    return () => observer.disconnect();
  }, []);
  const points = useMemo(() => workers.flatMap(worker => {
    const coords = pickLatLng(worker);
    return coords ? [{ ...coords, id: worker.id, name: worker.name ?? worker.workerProfile?.name ?? "Worker",
      skill: worker.skill ?? worker.workerProfile?.skill ?? worker.workerProfile?.skills?.[0] ?? worker.category ?? worker.workerProfile?.category }] : [];
  }).slice(0, 200), [workers]);
  const origin = center ?? points[0];
  return <div ref={host} style={{height}} className="relative isolate overflow-hidden rounded-xl border bg-muted">
    {origin && visible ? <WorkerMap points={points} lat={origin.lat} lng={origin.lng} zoom={zoom} />
      : <p className="grid h-full place-items-center p-4 text-sm text-muted-foreground">{origin ? "Loading map…" : "Set a location to see nearby workers."}</p>}
  </div>;
}
