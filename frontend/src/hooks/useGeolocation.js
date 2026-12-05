import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_ORIGIN as TANTA_CENTER } from '@/utils/geo';
const KEY = 'hakeem.geo';
/**
 * Real browser geolocation, only after the user asks. Until then (or if denied)
 * distances are measured from Tanta city centre and the UI says so — never fake GPS.
 */
export function useGeolocation() {
  const [origin, setOrigin] = useState(TANTA_CENTER);
  const [state, setState] = useState('default');
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      if (saved) {
        setOrigin(JSON.parse(saved));
        setState('granted');
      }
    } catch {
      /* ignore */
    }
  }, []);
  const request = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setState('denied');
      return;
    }
    setState('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setOrigin(p);
        setState('granted');
        try {
          sessionStorage.setItem(KEY, JSON.stringify(p));
        } catch {
          /* ignore */
        }
      },
      () => {
        setOrigin(TANTA_CENTER);
        setState('denied');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }, []);
  return { origin, state, request, isReal: state === 'granted' };
}
