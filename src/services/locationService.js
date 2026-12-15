// Real-Time Location & Geocoding Service

const NOMINATIM_BASE_URL =
  import.meta.env?.VITE_NOMINATIM_BASE_URL || 'https://nominatim.openstreetmap.org';

function createLinkedAbortController(externalSignal, timeoutMs = 6000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(new Error('Request timed out.')), timeoutMs);

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason || new DOMException('Aborted', 'AbortError'));
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      onExternalAbort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timeoutId);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    },
  };
}

/**
 * Get current real-time GPS coordinates using HTML5 Geolocation API
 */
export function getCurrentGPSCoordinates(options = {}) {
  return new Promise((resolve, reject) => {
    if (!navigator || !navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser.'));
      return;
    }

    const defaultOptions = {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
      ...options,
    };

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy || 0),
          timestamp: pos.timestamp,
        });
      },
      (err) => {
        let message = 'Unable to retrieve your location.';
        switch (err.code) {
          case 1: // PERMISSION_DENIED
            message = 'Location access was denied. Please allow location access in your browser address bar.';
            break;
          case 2: // POSITION_UNAVAILABLE
            message = 'GPS position unavailable. Please ensure your device location is turned on.';
            break;
          case 3: // TIMEOUT
            message = 'Location request timed out. Please try clicking "Locate Me" again.';
            break;
          default:
            message = err.message || message;
        }
        reject(new Error(message));
      },
      defaultOptions
    );
  });
}

/**
 * Watch real-time location as user moves
 */
export function watchLiveGPS(onUpdate, onError) {
  if (!navigator || !navigator.geolocation) {
    if (onError) onError(new Error('Geolocation is not supported by your browser.'));
    return () => {};
  }

  const watchId = navigator.geolocation.watchPosition(
    (pos) => {
      onUpdate({
        lat: Number(pos.coords.latitude.toFixed(6)),
        lng: Number(pos.coords.longitude.toFixed(6)),
        accuracy: Math.round(pos.coords.accuracy || 0),
        timestamp: pos.timestamp,
      });
    },
    (err) => {
      if (onError) onError(err);
    },
    {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 5000,
    }
  );

  return () => {
    navigator.geolocation.clearWatch(watchId);
  };
}

/**
 * Reverse Geocode (Coordinates -> Human-readable Address, Area, City)
 * Uses OpenStreetMap Nominatim Free Reverse Geocoding API
 */
export async function reverseGeocode(lat, lng, options = {}) {
  const { signal: externalSignal } = options;
  const { signal, cleanup } = createLinkedAbortController(externalSignal, 6000);

  try {
    const url = `${NOMINATIM_BASE_URL}/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`;
    const res = await fetch(url, {
      signal,
      headers: {
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      throw new Error(`Reverse geocoding failed (HTTP ${res.status}).`);
    }

    const data = await res.json();
    if (!data || typeof data !== 'object') {
      throw new Error('Unexpected response format from location service.');
    }
    const addr = data.address || {};

    // Extract area / neighborhood / locality
    const area =
      addr.suburb ||
      addr.neighbourhood ||
      addr.residential ||
      addr.subdistrict ||
      addr.quarter ||
      addr.road ||
      addr.city_district ||
      '';

    // Extract city / town / village / municipality
    const city =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.municipality ||
      addr.county ||
      addr.state_district ||
      '';

    // Create a concise, clean street / landmark address
    const streetParts = [
      addr.building || addr.house_number || '',
      addr.road || '',
      addr.suburb || addr.neighbourhood || '',
      addr.postcode ? `PIN: ${addr.postcode}` : '',
    ].filter(Boolean);

    const cleanAddress = streetParts.length > 0
      ? streetParts.join(', ')
      : data.display_name?.split(',').slice(0, 3).join(', ') || `GPS: ${lat}, ${lng}`;

    return {
      area: area || city || 'Current Location',
      city: city || 'Local Municipality',
      address: cleanAddress,
      fullDisplayName: data.display_name || '',
      postcode: addr.postcode || '',
      state: addr.state || '',
      country: addr.country || '',
      raw: data,
      isFallback: false,
      errorMessage: null,
    };
  } catch (error) {
    if (externalSignal?.aborted || error?.name === 'AbortError') {
      throw error;
    }
    console.warn('[LocationService] Reverse geocode fallback:', error.message);
    // Graceful fallback when offline or service throttled
    return {
      area: '',
      city: '',
      address: `GPS Pin: ${lat}, ${lng}`,
      fullDisplayName: `Coordinates: ${lat}, ${lng}`,
      postcode: '',
      state: '',
      country: '',
      raw: null,
      isFallback: true,
      errorMessage: error.message || 'Address lookup unavailable. Using GPS coordinates.',
    };
  } finally {
    cleanup();
  }
}

const KNOWN_LOCALITIES = [
  { lat: 12.9352, lng: 77.6245, name: 'Koramangala', displayName: 'Koramangala, Bangalore, Karnataka', area: 'Koramangala', city: 'Bangalore' },
  { lat: 12.9784, lng: 77.6408, name: 'Indiranagar', displayName: 'Indiranagar, Bangalore, Karnataka', area: 'Indiranagar', city: 'Bangalore' },
  { lat: 12.9116, lng: 77.6389, name: 'HSR Layout', displayName: 'HSR Layout, Bangalore, Karnataka', area: 'HSR Layout', city: 'Bangalore' },
  { lat: 12.925, lng: 77.5938, name: 'Jayanagar', displayName: 'Jayanagar, Bangalore, Karnataka', area: 'Jayanagar', city: 'Bangalore' },
  { lat: 12.9166, lng: 77.6101, name: 'BTM Layout', displayName: 'BTM Layout, Bangalore, Karnataka', area: 'BTM Layout', city: 'Bangalore' },
  { lat: 12.9698, lng: 77.75, name: 'Whitefield', displayName: 'Whitefield, Bangalore, Karnataka', area: 'Whitefield', city: 'Bangalore' },
  { lat: 13.0358, lng: 77.597, name: 'Hebbal', displayName: 'Hebbal, Bangalore, Karnataka', area: 'Hebbal', city: 'Bangalore' },
  { lat: 12.9716, lng: 77.5946, name: 'MG Road', displayName: 'MG Road, Bangalore, Karnataka', area: 'MG Road', city: 'Bangalore' },
  { lat: 19.0596, lng: 72.8295, name: 'Bandra West', displayName: 'Bandra West, Mumbai, Maharashtra', area: 'Bandra West', city: 'Mumbai' },
  { lat: 18.5204, lng: 73.8567, name: 'Shivajinagar', displayName: 'Shivajinagar, Pune, Maharashtra', area: 'Shivajinagar', city: 'Pune' },
  { lat: 28.6315, lng: 77.2167, name: 'Connaught Place', displayName: 'Connaught Place, New Delhi, Delhi', area: 'Connaught Place', city: 'New Delhi' },
];

/**
 * Search places anywhere by text query (e.g. "Indiranagar", "Mumbai", "Main St")
 */
export async function searchPlaces(query, options = {}) {
  if (!query || query.trim().length < 2) return [];

  const { signal: externalSignal } = options;
  const q = query.trim().toLowerCase();
  const localMatches = KNOWN_LOCALITIES.filter(
    (loc) =>
      loc.name.toLowerCase().includes(q) ||
      loc.city.toLowerCase().includes(q) ||
      loc.displayName.toLowerCase().includes(q)
  );

  const { signal, cleanup } = createLinkedAbortController(externalSignal, 6000);

  try {
    const url = `${NOMINATIM_BASE_URL}/search?format=json&q=${encodeURIComponent(
      query.trim()
    )}&limit=5&addressdetails=1`;

    const res = await fetch(url, {
      signal,
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
      throw new Error(`Location search failed (HTTP ${res.status}).`);
    }

    const list = await res.json();
    if (!Array.isArray(list)) {
      return localMatches;
    }

    const mapped = list.map((item) => {
      const addr = item.address || {};
      const area =
        addr.suburb ||
        addr.neighbourhood ||
        addr.residential ||
        addr.road ||
        item.name ||
        '';
      const city =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.municipality ||
        addr.state ||
        '';

      return {
        lat: Number(parseFloat(item.lat).toFixed(6)),
        lng: Number(parseFloat(item.lon).toFixed(6)),
        name: item.name || item.display_name.split(',')[0],
        displayName: item.display_name,
        area,
        city,
      };
    });

    return mapped.length > 0 ? mapped : localMatches;
  } catch (err) {
    if (externalSignal?.aborted || err?.name === 'AbortError') {
      throw err;
    }
    console.warn('[LocationService] Place search fallback:', err.message);
    if (localMatches.length > 0) {
      return localMatches;
    }
    throw new Error('Unable to reach location search service. Please check your connection and retry.');
  } finally {
    cleanup();
  }
}
