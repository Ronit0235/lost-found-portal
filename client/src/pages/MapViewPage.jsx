import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { itemsAPI } from '../services/api';
import StatusBadge from '../components/ui/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const makeIcon = (type, active = false) => L.divIcon({
  html: `<div style="
    width:${active ? 36 : 28}px;
    height:${active ? 36 : 28}px;
    background:${type === 'lost' ? '#ef4444' : '#22c55e'};
    border-radius:50% 50% 50% 0;
    transform:rotate(-45deg);
    border:${active ? '4px' : '3px'} solid white;
    box-shadow:0 ${active ? 8 : 4}px ${active ? 24 : 12}px rgba(0,0,0,${active ? 0.6 : 0.35});
    transition:all 0.2s;
  "></div>`,
  iconSize:   [active ? 36 : 28, active ? 36 : 28],
  iconAnchor: [active ? 18 : 14, active ? 36 : 28],
  popupAnchor:[0, active ? -36 : -28],
  className: '',
});

function FlyTo({ lat, lng }) {
  const map = useMap();
  useEffect(() => { if (lat && lng) map.flyTo([lat, lng], 16, { duration: 0.8 }); }, [lat, lng]);
  return null;
}

export default function MapViewPage() {
  const [items, setItems]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [activeItem, setActiveItem] = useState(null);
  const [typeFilter, setTypeFilter] = useState('');
  const [catFilter, setCatFilter]   = useState('');
  const [flyTo, setFlyTo]           = useState(null);

  useEffect(() => {
    itemsAPI.getAll({ limit: 500, status: 'open' })
      .then(r => setItems(r.data.data.filter(i => i.location?.lat && i.location?.lng)))
      .finally(() => setLoading(false));
  }, []);

  const filtered = items.filter(i => {
    if (typeFilter && i.type !== typeFilter) return false;
    if (catFilter  && i.category !== catFilter) return false;
    return true;
  });

  const cats = [...new Set(items.map(i => i.category))].sort();

  const handleItemClick = (item) => {
    setActiveItem(item);
    setFlyTo({ lat: item.location.lat, lng: item.location.lng });
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="h-[calc(100vh-4rem)] flex flex-col">

      {/* Top bar */}
      <div className="flex-shrink-0 px-4 py-3 border-b border-[var(--border)] bg-[var(--bg-card)] flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-lg font-bold text-[var(--text-1)]">Live Map</h1>
          <p className="text-xs text-[var(--text-3)]">{filtered.length} items with location</p>
        </div>

        <div className="flex gap-2 flex-wrap ml-auto">
          {/* Type filter */}
          {['', 'lost', 'found'].map(t => (
            <button key={t} onClick={() => setTypeFilter(t)}
              className={`pill text-xs ${typeFilter === t ? 'pill-active' : ''}`}>
              {t === '' ? 'All' : t === 'lost' ? '🔴 Lost' : '🟢 Found'}
            </button>
          ))}
          <select value={catFilter} onChange={e => setCatFilter(e.target.value)}
            className="field-input w-auto py-1.5 text-xs">
            <option value="">All Categories</option>
            {cats.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {/* Map + sidebar */}
      <div className="flex-1 flex overflow-hidden">

        {/* Sidebar — item list */}
        <div className="hidden sm:flex flex-col w-72 border-r border-[var(--border)] bg-[var(--bg-card)] overflow-y-auto flex-shrink-0">
          {loading ? <LoadingSpinner /> : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-[var(--text-3)] text-sm p-6 text-center">
              <span className="text-4xl mb-3">📍</span>
              No items with location data match your filters.
            </div>
          ) : (
            filtered.map(item => (
              <button key={item._id} onClick={() => handleItemClick(item)}
                className={`w-full text-left flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border)] hover:bg-[rgba(255,255,255,0.03)] transition-colors ${
                  activeItem?._id === item._id ? 'bg-brand-500/8 border-l-2 border-l-brand-500' : ''
                }`}>
                <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${item.type === 'lost' ? 'bg-danger-400' : 'bg-success-400'}`} />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--text-1)] truncate">{item.title}</p>
                  <p className="text-xs text-[var(--text-3)] truncate">{item.location.name || 'No address'}</p>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Map */}
        <div className="flex-1 relative">
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg-raised)]">
              <LoadingSpinner label="Loading map…" />
            </div>
          ) : (
            <MapContainer
              center={[20.5937, 78.9629]}
              zoom={5}
              style={{ height: '100%', width: '100%' }}
              className="z-0"
            >
              <TileLayer
                attribution='© <a href="https://www.openstreetmap.org/copyright">OSM</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {flyTo && <FlyTo lat={flyTo.lat} lng={flyTo.lng} />}

              {filtered.map(item => (
                <Marker
                  key={item._id}
                  position={[item.location.lat, item.location.lng]}
                  icon={makeIcon(item.type, activeItem?._id === item._id)}
                  eventHandlers={{ click: () => setActiveItem(item) }}
                >
                  <Popup>
                    <div style={{ minWidth: 200, fontFamily: 'Outfit, sans-serif' }}>
                      <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                        <span style={{
                          background: item.type === 'lost' ? 'rgba(239,68,68,0.15)' : 'rgba(34,197,94,0.15)',
                          color:      item.type === 'lost' ? '#f87171' : '#4ade80',
                          padding: '2px 8px', borderRadius: 99, fontSize: 11, fontWeight: 600,
                        }}>{item.type.toUpperCase()}</span>
                        <span style={{ background:'rgba(255,255,255,0.08)', color:'#b5ada5', padding:'2px 8px', borderRadius:99, fontSize:11 }}>
                          {item.category}
                        </span>
                      </div>
                      <p style={{ fontWeight: 700, fontSize: 14, margin: '0 0 4px', color: '#f5f0eb' }}>{item.title}</p>
                      <p style={{ fontSize: 12, color: '#7a7068', margin: '0 0 10px', lineHeight: 1.4 }}>
                        {item.description?.slice(0, 80)}{item.description?.length > 80 ? '…' : ''}
                      </p>
                      {item.location.name && (
                        <p style={{ fontSize: 11, color: '#7a7068', margin: '0 0 8px' }}>📍 {item.location.name}</p>
                      )}
                      <a href={`/items/${item._id}`}
                        style={{ display:'inline-block', background:'#ff8012', color:'white', padding:'6px 14px', borderRadius:8, fontSize:12, fontWeight:600, textDecoration:'none' }}>
                        View Details →
                      </a>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          )}

          {/* Legend */}
          <div className="absolute bottom-4 left-4 z-10 card p-3 flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-danger-400" />
              <span className="text-[var(--text-2)]">Lost</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-success-400" />
              <span className="text-[var(--text-2)]">Found</span>
            </div>
            <span className="text-[var(--text-3)]">{filtered.length} items</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
