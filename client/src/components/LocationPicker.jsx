import { useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const pinIcon = L.divIcon({
  html: `<div style="
    width:28px;height:28px;
    background:linear-gradient(135deg,#ff8012,#f06007);
    border-radius:50% 50% 50% 0;
    transform:rotate(-45deg);
    border:3px solid white;
    box-shadow:0 4px 16px rgba(255,128,18,0.5);
  "></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  className: '',
});

function ClickHandler({ onSelect }) {
  useMapEvents({ click: e => onSelect(e.latlng.lat, e.latlng.lng) });
  return null;
}

function LocateButton({ onLocate }) {
  const handleClick = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      pos => onLocate(pos.coords.latitude, pos.coords.longitude),
      () => {}
    );
  };
  return (
    <button
      type="button"
      onClick={handleClick}
      title="Use my location"
      style={{
        position: 'absolute', bottom: 10, right: 10, zIndex: 1000,
        background: 'var(--bg-raised)', border: '1px solid var(--border-md)',
        borderRadius: '10px', padding: '8px', cursor: 'pointer',
        display: 'flex', alignItems: 'center', gap: '6px',
        color: 'var(--text-1)', fontSize: '12px', fontFamily: 'Outfit,sans-serif',
        boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
        transition: 'all 0.2s',
      }}
    >
      <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
      My location
    </button>
  );
}

export default function LocationPicker({ lat, lng, onChange }) {
  const DEFAULT = [20.5937, 78.9629];
  const pos = lat && lng ? [lat, lng] : null;
  const mapRef = useRef(null);

  const handleLocate = (la, ln) => {
    onChange(la, ln);
    if (mapRef.current) mapRef.current.setView([la, ln], 15, { animate: true });
  };

  return (
    <div className="space-y-2">
      <div className="relative rounded-2xl overflow-hidden border border-[var(--border-md)]" style={{ height: '260px' }}>
        <MapContainer
          center={pos || DEFAULT}
          zoom={pos ? 14 : 5}
          style={{ height: '100%', width: '100%' }}
          ref={mapRef}
        >
          <TileLayer
            attribution='© <a href="https://www.openstreetmap.org/copyright">OSM</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onSelect={onChange} />
          {pos && <Marker position={pos} icon={pinIcon} />}
        </MapContainer>
        <LocateButton onLocate={handleLocate} />
      </div>

      {pos ? (
        <div className="flex items-center gap-2 px-1">
          <div className="w-2 h-2 rounded-full bg-brand-500 animate-pulse-brand flex-shrink-0" />
          <p className="text-xs text-brand-400 font-mono">
            {lat.toFixed(6)}, {lng.toFixed(6)}
          </p>
          <button
            type="button"
            onClick={() => onChange(null, null)}
            className="ml-auto text-xs text-[var(--text-3)] hover:text-danger-400 transition-colors"
          >
            Clear ✕
          </button>
        </div>
      ) : (
        <p className="text-xs text-[var(--text-3)] px-1 flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Click on the map to pin the exact location
        </p>
      )}
    </div>
  );
}
