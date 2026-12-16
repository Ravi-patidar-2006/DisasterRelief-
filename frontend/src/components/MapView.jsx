import React, { useEffect } from 'react';
import L from 'leaflet';
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import StatusBadge from './StatusBadge';
import { resolveAssetUrl } from '../services/api';

// Fix default marker icon paths in Vite builds
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const URGENCY_COLORS = {
  critical: '#f43f5e',
  high: '#f97316',
  medium: '#eab308',
  low: '#38bdf8',
};

function ClickHandler({ onPickLocation }) {
  useMapEvents({
    click(e) {
      if (onPickLocation) {
        onPickLocation(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
      }
    },
  });
  return null;
}

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center.length === 2) {
      map.setView(center, map.getZoom(), { animate: true });
    }
  }, [center[0], center[1]]);
  return null;
}

export default function MapView({
  requests = [],
  shelters = [],
  resources = [],
  center = [9.985, 76.295],
  zoom = 11,
  height = '480px',
  pickedCoords = null,
  onPickLocation = null,
}) {
  return (
    <div style={{ height }} className="w-full overflow-hidden rounded-2xl border border-slate-800 shadow-xl">
      <MapContainer center={center} zoom={zoom} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <RecenterMap center={center} />
        {onPickLocation && <ClickHandler onPickLocation={onPickLocation} />}

        {pickedCoords && (
          <Marker position={[pickedCoords.lat, pickedCoords.lng]}>
            <Popup>Selected Emergency Location</Popup>
          </Marker>
        )}

        {requests.map((r) => (
          <CircleMarker
            key={`req-${r.id}`}
            center={[r.latitude, r.longitude]}
            radius={r.urgency === 'critical' ? 11 : 8}
            pathOptions={{
              color: URGENCY_COLORS[r.urgency] || '#38bdf8',
              fillColor: URGENCY_COLORS[r.urgency] || '#38bdf8',
              fillOpacity: 0.7,
              weight: 2,
            }}
          >
            <Popup>
              <div className="min-w-[200px] text-slate-900">
                <div className="font-bold text-sm">#{r.id}: {r.title}</div>
                <div className="mt-1 flex gap-1.5 text-xs">
                  <span className="rounded bg-slate-200 px-1.5 py-0.5 font-semibold uppercase">{r.category}</span>
                  <span className="rounded bg-rose-100 px-1.5 py-0.5 font-semibold uppercase text-rose-800">{r.urgency}</span>
                  <span className="rounded bg-sky-100 px-1.5 py-0.5 font-semibold uppercase text-sky-800">{r.status}</span>
                </div>
                <p className="mt-1.5 text-xs text-slate-700">{r.description}</p>
                {r.photo_url && (
                  <img
                    src={resolveAssetUrl(r.photo_url)}
                    alt={`Request #${r.id}`}
                    className="mt-1.5 h-24 w-full rounded object-cover"
                  />
                )}
                <div className="mt-1 text-[11px] text-slate-500">
                  Location: {r.location_label} • People: {r.people_affected}
                </div>
              </div>
            </Popup>
          </CircleMarker>
        ))}

        {shelters.map((s) => (
          <CircleMarker
            key={`shelter-${s.id}`}
            center={[s.latitude, s.longitude]}
            radius={9}
            pathOptions={{
              color: s.is_verified ? '#10b981' : '#94a3b8',
              fillColor: s.is_verified ? '#10b981' : '#94a3b8',
              fillOpacity: 0.75,
              weight: 2,
            }}
          >
            <Popup>
              <div className="min-w-[190px] text-slate-900">
                <div className="font-bold text-sm">{s.name}</div>
                <div className="text-xs font-semibold text-emerald-700">
                  {s.is_verified ? 'Verified Safe Shelter' : 'Unverified (Not Confirmed)'}
                </div>
                <p className="mt-1 text-xs">{s.address}</p>
                <p className="mt-1 text-xs">
                  Free Spots: <strong>{Math.max(0, s.capacity - s.occupied)}</strong> / {s.capacity}
                </p>
                {s.contact_phone && <p className="text-xs text-slate-600">Tel: {s.contact_phone}</p>}
              </div>
            </Popup>
          </CircleMarker>
        ))}

        {resources
          .filter((res) => res.latitude && res.longitude)
          .map((res) => (
            <CircleMarker
              key={`res-${res.id}`}
              center={[res.latitude, res.longitude]}
              radius={7}
              pathOptions={{
                color: '#8b5cf6',
                fillColor: '#8b5cf6',
                fillOpacity: 0.65,
                weight: 2,
              }}
            >
              <Popup>
                <div className="min-w-[180px] text-slate-900">
                  <div className="font-bold text-sm">{res.name}</div>
                  <div className="text-xs text-purple-700 font-semibold">{res.organization_name}</div>
                  <div className="mt-1 text-xs">
                    Available: <strong>{res.quantity} {res.unit}</strong> ({res.availability})
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          ))}
      </MapContainer>
    </div>
  );
}
