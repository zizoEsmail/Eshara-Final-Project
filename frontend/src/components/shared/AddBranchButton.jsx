import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { Crosshair, Plus } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import { useI18n } from '@/i18n/I18nProvider';
import { Button, ErrorState, Input, Modal, Select, Toggle } from '@/components/ui';
import { DEFAULT_ORIGIN } from '@/utils/geo';
import { apiErrorText } from '@/utils/apiError';

function ClickToPick({ onPick }) {
  useMapEvents({ click: (e) => onPick({ lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) }) });
  return null;
}

/** Moves the map to the chosen point (e.g. after "use my location", which may be outside the current view). */
function FlyToPoint({ pos }) {
  const map = useMap();
  // The map lives in a modal that animates in: until it has a real size Leaflet's maths returns NaN.
  useEffect(() => {
    const id = setTimeout(() => map.invalidateSize(), 300);
    return () => clearTimeout(id);
  }, [map]);
  useEffect(() => {
    if (!pos || !Number.isFinite(pos.lat) || !Number.isFinite(pos.lng)) return;
    map.invalidateSize();
    const { x, y } = map.getSize();
    try {
      // flyTo's zoom animation breaks on a zero-size map; setView is safe and still pans smoothly
      map.setView([pos.lat, pos.lng], Math.max(map.getZoom() || 12, 16), { animate: x > 0 && y > 0 });
    } catch {
      /* the marker is still placed; the view will catch up on the next resize */
    }
  }, [pos, map]);
  return null;
}

const EMPTY = { nameAr: '', nameEn: '', cityAr: '', cityEn: '', addressAr: '', addressEn: '', phone: '', is24Hours: false, hasEmergency: false, homeCollection: false };

/**
 * "Add branch" for verified providers. `types` = facility types this role may create
 * (one → fixed; several → a select). `create(body)` is the role's service method.
 */
export function AddBranchButton({ types, create, labelKey = 'branch.add', withFee = false, variant }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(EMPTY);
  const [type, setType] = useState(types[0]);
  const [pos, setPos] = useState(null);
  const [locError, setLocError] = useState(false);
  const [locating, setLocating] = useState(false);
  const [fee, setFee] = useState('');
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e?.target ? e.target.value : e }));

  const save = useMutation({
    mutationFn: () =>
      create({
        type,
        name: { en: f.nameEn, ar: f.nameAr },
        address: { en: f.addressEn, ar: f.addressAr },
        city: { en: f.cityEn, ar: f.cityAr },
        phone: f.phone.trim(),
        lat: pos.lat,
        lng: pos.lng,
        is24Hours: f.is24Hours,
        hasEmergency: type === 'Hospital' && f.hasEmergency,
        homeCollection: type === 'Laboratory' && f.homeCollection,
        ...(withFee ? { consultationFee: Number(fee) } : {}),
      }),
    onSuccess: () => {
      qc.invalidateQueries();
      setOpen(false);
      setF(EMPTY);
      setPos(null);
      setFee('');
    },
  });

  const myLocation = () => {
    setLocError(false);
    if (!navigator.geolocation) return setLocError(true);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLocating(false);
        setPos({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) });
      },
      () => {
        setLocating(false);
        setLocError(true);
      },
      // network-based position is enough for a branch pin and answers much faster on laptops
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 },
    );
  };

  const long = (v) => v.trim().length >= 2;
  const valid = long(f.nameAr) && long(f.nameEn) && long(f.cityAr) && long(f.cityEn) && long(f.addressAr) && long(f.addressEn) && /^0\d{8,10}$/.test(f.phone.trim()) && pos && (!withFee || (Number.isInteger(Number(fee)) && Number(fee) > 0));

  return (
    <>
      <Button size="sm" variant={variant} icon={<Plus className="h-4 w-4" />} onClick={() => { save.reset(); setOpen(true); }}>{t(labelKey)}</Button>
      <Modal open={open} onClose={() => setOpen(false)} title={t(labelKey)}>
        <div className="grid gap-4">
          {types.length > 1 && (
            <Select label={t('branch.type')} value={type} onChange={(e) => setType(e.target.value)}>
              {types.map((x) => <option key={x} value={x}>{t(`branch.types.${x}`)}</option>)}
            </Select>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label={t('branch.nameAr')} value={f.nameAr} onChange={set('nameAr')} dir="rtl" />
            <Input label={t('branch.nameEn')} value={f.nameEn} onChange={set('nameEn')} dir="ltr" />
            <Input label={t('branch.cityAr')} value={f.cityAr} onChange={set('cityAr')} dir="rtl" />
            <Input label={t('branch.cityEn')} value={f.cityEn} onChange={set('cityEn')} dir="ltr" />
            <Input label={t('branch.addressAr')} value={f.addressAr} onChange={set('addressAr')} dir="rtl" />
            <Input label={t('branch.addressEn')} value={f.addressEn} onChange={set('addressEn')} dir="ltr" />
            <Input label={t('branch.phone')} value={f.phone} onChange={set('phone')} dir="ltr" inputMode="tel" placeholder="040XXXXXXX" />
            {withFee && <Input label={t('branch.fee')} type="number" min={1} value={fee} onChange={(e) => setFee(e.target.value)} dir="ltr" />}
          </div>
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-ink-soft">{t('branch.location')}</span>
              <Button size="sm" variant="ghost" icon={<Crosshair className="h-4 w-4" />} loading={locating} onClick={myLocation}>{t('branch.useMyLocation')}</Button>
            </div>
            <div className="h-56 overflow-hidden rounded-2xl ring-1 ring-line">
              <MapContainer center={[DEFAULT_ORIGIN.lat, DEFAULT_ORIGIN.lng]} zoom={12} scrollWheelZoom className="h-full w-full">
                <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <ClickToPick onPick={setPos} />
                <FlyToPoint pos={pos} />
                {pos && <CircleMarker center={[pos.lat, pos.lng]} radius={10} pathOptions={{ color: '#03045E', fillColor: '#00B4D8', fillOpacity: 0.9, weight: 3 }} />}
              </MapContainer>
            </div>
            <p className={`mt-1.5 text-xs ${locError ? 'text-danger' : 'text-ink-muted'}`} dir={pos && !locError ? 'ltr' : undefined}>
              {locError ? t('branch.locError') : pos ? `${pos.lat}, ${pos.lng}` : t('branch.pickHint')}
            </p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Toggle checked={f.is24Hours} onChange={set('is24Hours')} label={t('branch.open24')} />
            {type === 'Hospital' && <Toggle checked={f.hasEmergency} onChange={set('hasEmergency')} label={t('branch.emergency')} />}
            {type === 'Laboratory' && <Toggle checked={f.homeCollection} onChange={set('homeCollection')} label={t('branch.homeCollection')} />}
          </div>
          {!f.is24Hours && <p className="text-xs text-ink-muted">{t('branch.hoursNote')}</p>}
          {save.isError && <ErrorState message={apiErrorText(t, save.error)} />}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>{t('common.cancel')}</Button>
            <Button disabled={!valid} loading={save.isPending} onClick={() => save.mutate()}>{t('branch.save')}</Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
