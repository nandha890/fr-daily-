export interface GeofenceConfig {
  geofenceEnabled: boolean;
  officeLocationName: string;
  officeLatitude: number;
  officeLongitude: number;
  geofenceRadiusMeters: number;
}

export const DEFAULT_GEOFENCE_CONFIG: GeofenceConfig = {
  geofenceEnabled: true,
  officeLocationName: 'Main Logistics HQ (Hyderabad)',
  officeLatitude: 17.385,
  officeLongitude: 78.4867,
  geofenceRadiusMeters: 500,
};

/**
 * Calculates distance in meters between two GPS coordinates using Haversine formula.
 */
export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Formats total worked minutes in plain English (e.g. 120 -> "2 hrs", 135 -> "2 hrs 15 mins").
 */
export function formatWorkedDuration(totalMinutes?: number | null): string {
  if (totalMinutes === null || totalMinutes === undefined) return '--';
  const mins = Math.max(0, Math.round(totalMinutes));
  if (mins === 0) return '< 1 min';
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hrs === 0) return `${rem} min${rem === 1 ? '' : 's'}`;
  if (rem === 0) return `${hrs} hr${hrs === 1 ? '' : 's'}`;
  return `${hrs} hr${hrs === 1 ? '' : 's'} ${rem} min${rem === 1 ? '' : 's'}`;
}

/**
 * Requests the browser's live GPS location for geofence verification.
 */
export function getCurrentGpsPosition(): Promise<{ latitude: number; longitude: number; accuracy: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Your browser does not support GPS location. Please use a modern browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy || 0),
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location permission was denied. Please allow Location access in your browser to save your live working location.'));
        } else if (err.code === err.TIMEOUT) {
          reject(new Error('Timed out while getting your GPS location. Please try again.'));
        } else {
          reject(new Error('Could not determine your GPS location. Please turn on device location services.'));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 15000,
      }
    );
  });
}

/**
 * Resolves GPS coordinates to a readable live location label (e.g. "Banjara Hills, Hyderabad (17.4123, 78.4412)"),
 * falling back cleanly to formatted coordinates if offline or blocked.
 */
export async function resolveLiveLocationLabel(latitude: number, longitude: number): Promise<string> {
  const coordText = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (resp.ok) {
      const data = await resp.json();
      const addr = data?.address || {};
      const area = addr.suburb || addr.neighbourhood || addr.road || addr.village || addr.town;
      const city = addr.city || addr.state_district || addr.state;
      const place = [area, city].filter(Boolean).join(', ');
      if (place) {
        return `${place} (${coordText})`;
      }
    }
  } catch {
    // Fallback cleanly to coordinates
  }
  return `Live GPS (${coordText})`;
}

const LOGIN_LOCATION_CACHE_KEY = 'frdaily_captured_login_location';

export interface CachedLoginLocation {
  label: string;
  latitude: number;
  longitude: number;
  capturedAt: string;
}

export function saveCapturedLoginLocation(loc: CachedLoginLocation) {
  try {
    localStorage.setItem(LOGIN_LOCATION_CACHE_KEY, JSON.stringify(loc));
  } catch {}
}

export function getCachedLoginLocation(): CachedLoginLocation | null {
  try {
    const raw = localStorage.getItem(LOGIN_LOCATION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.latitude === 'number' && typeof parsed?.longitude === 'number') {
      const todayDate = new Date().toISOString().split('T')[0];
      if (!parsed.capturedAt || String(parsed.capturedAt).startsWith(todayDate)) {
        return parsed;
      }
    }
  } catch {}
  return null;
}

/**
 * Non-blocking capture of user's live GPS location when logging into the portal
 * so it is ready and saved along with attendance logs.
 */
export async function captureAndCacheLoginLocation(): Promise<CachedLoginLocation | null> {
  try {
    const gps = await getCurrentGpsPosition();
    const label = await resolveLiveLocationLabel(gps.latitude, gps.longitude);
    const cached: CachedLoginLocation = {
      label,
      latitude: gps.latitude,
      longitude: gps.longitude,
      capturedAt: new Date().toISOString(),
    };
    saveCapturedLoginLocation(cached);
    return cached;
  } catch {
    return null;
  }
}

/**
 * Captures current browser/phone GPS position (falling back to location captured during login)
 * and calculates distance from office. Users can work from anywhere — never blocks clock-in/out.
 */
export async function verifyGeofenceForPunch(config: GeofenceConfig): Promise<{
  allowed: boolean;
  latitude?: number;
  longitude?: number;
  distanceMeters?: number;
  insideOffice?: boolean;
  cachedLabel?: string;
  error?: string;
}> {
  try {
    const gps = await getCurrentGpsPosition();
    const distance = haversineDistanceMeters(
      gps.latitude,
      gps.longitude,
      config.officeLatitude,
      config.officeLongitude
    );
    return {
      allowed: true,
      latitude: gps.latitude,
      longitude: gps.longitude,
      distanceMeters: distance,
      insideOffice: distance <= config.geofenceRadiusMeters,
    };
  } catch {
    const cached = getCachedLoginLocation();
    if (cached) {
      const distance = haversineDistanceMeters(
        cached.latitude,
        cached.longitude,
        config.officeLatitude,
        config.officeLongitude
      );
      return {
        allowed: true,
        latitude: cached.latitude,
        longitude: cached.longitude,
        distanceMeters: distance,
        insideOffice: distance <= config.geofenceRadiusMeters,
        cachedLabel: cached.label,
      };
    }
    return {
      allowed: true,
    };
  }
}

