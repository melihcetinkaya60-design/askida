"use client";

import Link from "next/link";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import { businessNowLine, formatTRY, statsLine, totalAvailable, type BusinessSummary } from "@askida/shared";
import "leaflet/dist/leaflet.css";

const BRAND = "#e8590c";
const LEAF = "#2f9e44";

export default function BusinessMap({ points }: { points: BusinessSummary[] }) {
  return (
    <MapContainer center={[41.02, 28.96]} zoom={13} scrollWheelZoom className="h-[70vh] w-full rounded-2xl ring-1 ring-ink/10">
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="© OpenStreetMap katkıcıları"
      />
      {points.map((b) => {
        const color = b.category === "FOOD" ? BRAND : LEAF;
        return (
          <CircleMarker
            key={b.id}
            center={[b.lat, b.lng]}
            radius={11}
            pathOptions={{ color, fillColor: color, fillOpacity: 0.7 }}
          >
            <Popup>
              <p className="font-semibold">{b.name}</p>
              <p>Askıda: {totalAvailable(b)}{b.openNow != null && ` · ${b.openNow ? "Şu an açık" : "Şu an kapalı"}`}</p>
              <p className="text-xs">{statsLine(b.stats)}</p>
              <p className="text-xs">{businessNowLine(b.stats)}</p>
              {b.listings.slice(0, 2).map((l) => (
                <p key={l.id}>
                  • {l.title}{" "}
                  <span className={l.phase === "DISCOUNT" ? "font-semibold text-orange-700" : "font-semibold text-green-700"}>
                    {l.phase === "DISCOUNT" && l.discountPriceKurus != null
                      ? `Son saat indirimli · ${formatTRY(l.discountPriceKurus)}`
                      : "Ücretsiz askıda"}
                  </span>
                </p>
              ))}
              <Link href={`/q/${b.qrSlug}`} className="font-semibold text-brand-dark">Detay →</Link>
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
