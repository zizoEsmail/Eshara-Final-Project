import { useEffect, useMemo, useRef } from 'react';
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import { DEFAULT_ORIGIN } from '@/utils/geo';
import 'leaflet/dist/leaflet.css';
const COLORS = {
  Hospital: '#03045E',
  Clinic: '#0077B6',
  OutpatientClinic: '#0096C7',
  Laboratory: '#00B4D8',
  Pharmacy: '#48CAE4',
  Doctor: '#0077B6',
};
const iconCache = new Map();
function pinIcon(type, active) {
  const key = `${type}-${active}`;
  const cached = iconCache.get(key);
  if (cached) return cached;
  const c = COLORS[type];
  const s = active ? 40 : 30;
  const icon = L.divIcon({
    className: 'hk-marker',
    iconSize: [s, s],
    iconAnchor: [s / 2, s],
    popupAnchor: [0, -s + 4],
    html: `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path d="M12 23s8-7.4 8-13.2A8 8 0 0 0 4 9.8C4 15.6 12 23 12 23z" fill="${c}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="10" r="3.2" fill="#fff"/></svg>`,
  });
  iconCache.set(key, icon);
  return icon;
}
/** Leaflet can't compute views for a zero-sized (hidden / collapsing) container — it yields NaN. */
function isSized(map) {
  const size = map.getSize();
  return size.x > 0 && size.y > 0;
}
const validPoint = (p) => Number.isFinite(p?.position?.lat) && Number.isFinite(p?.position?.lng);
function fit(map, coords) {
  if (coords.length === 0 || !isSized(map)) return false;
  if (coords.length === 1) map.setView(coords[0], 15, { animate: false });
  else map.fitBounds(L.latLngBounds(coords), { padding: [36, 36], maxZoom: 15, animate: false });
  return true;
}
function FitBounds({ points, origin }) {
  const map = useMap();
  const key = points.map((p) => p.id).join(',');
  const pending = useRef(false);
  const coordsRef = useRef([]);
  useEffect(() => {
    const coords = points.map((p) => [p.position.lat, p.position.lng]);
    if (origin) coords.push([origin.lat, origin.lng]);
    coordsRef.current = coords;
    pending.current = !fit(map, coords);
  }, [key, map]);
  // Keep Leaflet in sync with the container size (window resize, responsive show/hide)
  useEffect(() => {
    const el = map.getContainer();
    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
      if (pending.current && isSized(map)) pending.current = !fit(map, coordsRef.current);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [map]);
  return null;
}
function FlyTo({ target }) {
  const map = useMap();
  useEffect(() => {
    if (!target || !Number.isFinite(target.lat) || !Number.isFinite(target.lng)) return;
    const zoom = Math.max(map.getZoom() || 13, 14);
    if (isSized(map)) map.flyTo([target.lat, target.lng], zoom, { duration: 0.5 });
    else map.setView([target.lat, target.lng], zoom, { animate: false });
  }, [target, map]);
  return null;
}
export function MapView({ points, origin, showOrigin, originLabel, activeId, onSelect, className, renderPopup }) {
  const center = useMemo(() => (origin ? [origin.lat, origin.lng] : [DEFAULT_ORIGIN.lat, DEFAULT_ORIGIN.lng]), [origin]);
  points = points.filter(validPoint);
  const active = points.find((p) => p.id === activeId);
  return (
    <MapContainer center={center} zoom={13} scrollWheelZoom className={className ?? 'h-full w-full'} attributionControl>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds points={points} origin={showOrigin ? origin : undefined} />
      <FlyTo target={active?.position} />
      {showOrigin && origin && (
        <CircleMarker
          center={[origin.lat, origin.lng]}
          radius={8}
          pathOptions={{ color: '#fff', weight: 3, fillColor: '#0077B6', fillOpacity: 1 }}
        >
          {originLabel && <Popup>{originLabel}</Popup>}
        </CircleMarker>
      )}
      {points.map((p) => (
        <Marker
          key={p.id}
          position={[p.position.lat, p.position.lng]}
          icon={pinIcon(p.type, p.id === activeId)}
          zIndexOffset={p.id === activeId ? 1000 : 0}
          eventHandlers={{ click: () => onSelect?.(p.id) }}
        >
          <Popup>
            {renderPopup ? (
              renderPopup(p)
            ) : (
              <div className="min-w-[160px]">
                <p className="font-semibold text-ink">{p.label}</p>
                {p.sublabel && <p className="text-xs text-ink-muted">{p.sublabel}</p>}
              </div>
            )}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
