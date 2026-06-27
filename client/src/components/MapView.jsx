import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const makeIcon = (type) => L.divIcon({
  html: `<div style="
    width:32px;height:32px;
    background:${type === 'lost' ? '#ef4444' : '#22c55e'};
    border-radius:50% 50% 50% 0;
    transform:rotate(-45deg);
    border:3px solid white;
    box-shadow:0 4px 16px rgba(0,0,0,0.4);
  "></div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
  className: '',
});

function Recenter({ lat, lng }) {
  const map = useMap();
  useEffect(() => { if (lat && lng) map.setView([lat, lng], 14, { animate: true }); }, [lat, lng]);
  return null;
}

export default function MapView({ lat, lng, locationName, type = 'lost', height = '280px', interactive = true }) {
  if (!lat || !lng) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-raised)] flex flex-col items-center justify-center gap-2 text-[var(--text-3)]" style={{ height }}>
        <svg className="w-8 h-8 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
        </svg>
        <span className="text-sm">No location provided</span>
      </div>
    );
  }

  return (
    <div className="rounded-2xl overflow-hidden border border-[var(--border)]" style={{ height }}>
      <MapContainer center={[lat, lng]} zoom={14} style={{ height: '100%', width: '100%' }}
        zoomControl={interactive} dragging={interactive}
        scrollWheelZoom={false} doubleClickZoom={interactive}>
        <TileLayer attribution='© <a href="https://www.openstreetmap.org/copyright">OSM</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Marker position={[lat, lng]} icon={makeIcon(type)}>
          <Popup>
            <div className="text-sm font-medium py-0.5">{locationName || 'Item Location'}</div>
          </Popup>
        </Marker>
        <Recenter lat={lat} lng={lng} />
      </MapContainer>
    </div>
  );
}
