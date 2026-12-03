"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

type Point = { id: string; name: string; lat: number; lng: number; skill?: string | null };

export default function WorkerMap({ points, lat, lng, zoom }: { points: Point[]; lat: number; lng: number; zoom: number }) {
  const host = useRef<HTMLDivElement>(null);
  const instance = useRef<L.Map | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (!host.current) return;
    const map = L.map(host.current, { scrollWheelZoom: false, preferCanvas: true });
    instance.current = map;
    L.tileLayer(process.env.NEXT_PUBLIC_OSM_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
      maxZoom: 19,
    }).addTo(map);
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(host.current);
    return () => { observer.disconnect(); map.remove(); instance.current = null; };
  }, []);

  useEffect(() => { instance.current?.setView([lat, lng], zoom); }, [lat, lng, zoom]);
  useEffect(() => {
    const map = instance.current;
    if (!map) return;
    const markers = L.layerGroup().addTo(map);
    const byArea = new Map<string, Point[]>();
    for (const point of points) {
      const key = `${point.lat},${point.lng}`;
      const group = byArea.get(key);
      if (group) group.push(point);
      else byArea.set(key, [point]);
    }
    for (const group of byArea.values()) {
      const point = group[0];
      L.circleMarker([point.lat, point.lng], {radius: 7, weight: 2, color: "#fff", fillColor: "#2454aa", fillOpacity: 1})
        .addTo(markers).bindPopup(() => {
          const box = document.createElement("div");
          for (const point of group) {
            const title = document.createElement("strong");
            title.textContent = point.name;
            const skill = document.createElement("div");
            skill.textContent = point.skill ?? "";
            const link = document.createElement("a");
            const href = "/workers/" + encodeURIComponent(point.id);
            link.href = href;
            link.textContent = "View profile";
            link.onclick = event => {
              if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
              event.preventDefault(); router.push(href);
            };
            box.append(title, skill, link);
          }
          return box;
        });
    }
    return () => { markers.remove(); };
  }, [points, router]);
  return <div ref={host} aria-label="Nearby workers map" className="h-full w-full" />;
}
