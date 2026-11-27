"use client";

import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import type { ImpactMapItem } from "@/lib/types";
import "leaflet/dist/leaflet.css";

export default function ImpactMap({ items }: { items: ImpactMapItem[] }) {
  const max = Math.max(1, ...items.map((i) => i.usedUnits));
  const center: [number, number] = items.length ? [items[0].lat, items[0].lng] : [41.02, 28.96];
  return (
    <MapContainer center={center} zoom={11} scrollWheelZoom className="h-[60vh] w-full rounded-2xl ring-1 ring-ink/10">
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap katkıcıları" />
      {items.map((i) => (
        <CircleMarker
          key={i.district}
          center={[i.lat, i.lng]}
          radius={8 + 32 * Math.sqrt(i.usedUnits / max)}
          pathOptions={{ color: "#e8590c", fillColor: "#e8590c", fillOpacity: 0.45 }}
        >
          <Popup>
            <p className="font-semibold">{i.district}</p>
            <p>{i.usedUnits} askı ulaştı</p>
            <p className="text-xs">{i.donatedUnits} bırakıldı · {i.businessCount} işletme</p>
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
