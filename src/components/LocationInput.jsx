// LocationInput Component with Real-Time Geolocation & Reverse Geocoding

import { useState } from 'react';
import FormInput from './common/FormInput';
import { getCurrentGPSCoordinates, reverseGeocode } from '../services/locationService';

function LocationInput({
  location,
  city,
  address,
  coordinates,
  errors = {},
  onLocationChange,
  onCityChange,
  onAddressChange,
  onCoordinatesChange,
}) {
  const [isLocating, setIsLocating] = useState(false);
  const [locationStatus, setLocationStatus] = useState('');
  const [locationError, setLocationError] = useState('');

  async function handleAutoLocation() {
    setIsLocating(true);
    setLocationError('');
    setLocationStatus('📡 Acquiring real-time device GPS...');

    try {
      // 1. Get high-accuracy GPS coordinates from device
      const coords = await getCurrentGPSCoordinates({
        enableHighAccuracy: true,
        timeout: 12000,
      });

      if (onCoordinatesChange) {
        onCoordinatesChange({ lat: coords.lat, lng: coords.lng });
      }

      setLocationStatus('🌍 Finding address and city details...');

      // 2. Perform live reverse-geocoding via OpenStreetMap Nominatim
      const geoData = await reverseGeocode(coords.lat, coords.lng);

      if (geoData.area) {
        onLocationChange(geoData.area);
      }
      if (geoData.city) {
        onCityChange(geoData.city);
      }
      if (geoData.address) {
        onAddressChange(geoData.address);
      }

      if (geoData.isFallback) {
        setLocationError(
          geoData.errorMessage ||
            `GPS coordinates captured (${coords.lat}, ${coords.lng}), but address lookup is offline. Please enter Area and City manually.`
        );
        setLocationStatus(`GPS Coordinates Captured: ${coords.lat}, ${coords.lng}`);
      } else {
        setLocationStatus(
          `✓ GPS Detected: ${geoData.area ? `${geoData.area}, ` : ''}${geoData.city}`
        );
      }
    } catch (err) {
      console.warn('[LocationInput] Auto location error:', err.message);
      setLocationError(err.message || 'Could not detect your automatic GPS location.');
      setLocationStatus('');
    } finally {
      setIsLocating(false);
    }
  }

  return (
    <fieldset style={{ border: 'none', padding: 0, margin: '20px 0 0 0' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '12px',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        <legend className="form-label" style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>
          Location Details <span style={{ color: 'var(--danger)' }}>*</span>
        </legend>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleAutoLocation}
          disabled={isLocating}
          title="Auto-detect current real-time GPS location coordinates and address"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: isLocating ? 'rgba(37, 99, 235, 0.1)' : undefined,
          }}
        >
          {isLocating ? (
            <>
              <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }}>⏳</span>
              <span>Detecting GPS...</span>
            </>
          ) : (
            <>
              <span>🎯</span>
              <span>Auto-Detect Live Location</span>
            </>
          )}
        </button>
      </div>

      {/* Real-time status or feedback */}
      {locationStatus && (
        <div
          style={{
            marginBottom: '14px',
            padding: '8px 12px',
            borderRadius: '6px',
            backgroundColor: '#f0fdf4',
            border: '1px solid #bbf7d0',
            color: '#166534',
            fontSize: '0.82rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <span>📍</span>
          <span>{locationStatus}</span>
        </div>
      )}

      {/* Geolocation error notification */}
      {locationError && (
        <div
          style={{
            marginBottom: '14px',
            padding: '8px 12px',
            borderRadius: '6px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            fontSize: '0.8rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>⚠️ {locationError}</span>
          <button
            type="button"
            onClick={handleAutoLocation}
            style={{
              background: 'none',
              border: 'none',
              color: '#b91c1c',
              fontWeight: 700,
              cursor: 'pointer',
              textDecoration: 'underline',
              fontSize: '0.8rem',
            }}
          >
            Retry
          </button>
        </div>
      )}

      <div className="grid-2">
        <FormInput
          label="Area / Locality"
          id="location-area"
          name="location"
          required
          placeholder="e.g. Indiranagar, Connaught Place, Bandra West"
          value={location}
          onChange={(e) => onLocationChange(e.target.value)}
          error={errors.location}
        />

        <FormInput
          label="City"
          id="location-city"
          name="city"
          required
          placeholder="e.g. Bangalore, Delhi, Mumbai, Pune"
          value={city}
          onChange={(e) => onCityChange(e.target.value)}
          error={errors.city}
        />
      </div>

      <FormInput
        label="Specific Landmark or Street Address"
        id="location-address"
        name="address"
        placeholder="e.g. Opposite Community Park, Gate No. 2"
        value={address}
        onChange={(e) => onAddressChange(e.target.value)}
        helperText={
          coordinates
            ? `Selected GPS Coordinates: ${coordinates.lat}, ${coordinates.lng}`
            : 'Provide nearby landmarks or use the map below to pinpoint the exact site.'
        }
      />
    </fieldset>
  );
}

export default LocationInput;
