// ReportMap Component with Real-Time Live GPS, Reverse Geocoding & Place Search

import { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  getCurrentGPSCoordinates,
  reverseGeocode,
  searchPlaces,
} from '../services/locationService';

function ReportMap({
  selectedCoordinates,
  onSelectCoordinates,
  existingComplaints = [],
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const selectionMarkerRef = useRef(null);
  const accuracyCircleRef = useRef(null);
  const liveLocationMarkerRef = useRef(null);
  const searchDebounceRef = useRef(null);
  const searchAbortRef = useRef(null);
  const reverseAbortRef = useRef(null);
  const searchContainerRef = useRef(null);

  // UI state for location detection and search
  const [isDetecting, setIsDetecting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [searchNotice, setSearchNotice] = useState('');
  const [searchFailed, setSearchFailed] = useState(false);
  const [locationError, setLocationError] = useState('');

  // Default initial center (used as fallback before GPS lock)
  const defaultCenter = [12.9352, 77.6245];
  const initialCenter = selectedCoordinates
    ? [selectedCoordinates.lat, selectedCoordinates.lng]
    : defaultCenter;

  const safeReverseGeocode = useCallback(async (lat, lng) => {
    if (reverseAbortRef.current) {
      reverseAbortRef.current.abort();
    }
    const controller = new AbortController();
    reverseAbortRef.current = controller;
    return reverseGeocode(lat, lng, { signal: controller.signal });
  }, []);

  /**
   * Update or create the pinned location marker on the map
   */
  const placeSelectionMarker = useCallback((lat, lng, popupText = null) => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    const pinIcon = L.divIcon({
      className: 'user-pin-marker',
      html: `<div style="font-size: 28px; text-shadow: 0 3px 6px rgba(0,0,0,0.35); transform: translate(-12px, -28px); cursor: pointer;">📍</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 28],
    });

    if (selectionMarkerRef.current) {
      selectionMarkerRef.current.setLatLng([lat, lng]);
    } else {
      selectionMarkerRef.current = L.marker([lat, lng], {
        icon: pinIcon,
        draggable: true,
      }).addTo(map);

      // Allow dragging the pin to fine-tune exact spot
      selectionMarkerRef.current.on('dragend', async (event) => {
        const position = event.target.getLatLng();
        const draggedLat = Number(position.lat.toFixed(6));
        const draggedLng = Number(position.lng.toFixed(6));

        setStatusMessage('Reverse-geocoding pinned location...');
        try {
          const geoData = await safeReverseGeocode(draggedLat, draggedLng);
          setStatusMessage(`Pinned: ${geoData.area || geoData.city || 'Custom Location'}`);
          if (geoData.isFallback && geoData.errorMessage) {
            setLocationError(geoData.errorMessage);
          } else {
            setLocationError('');
          }

          if (onSelectCoordinates) {
            onSelectCoordinates({ lat: draggedLat, lng: draggedLng }, geoData);
          }

          selectionMarkerRef.current
            .bindPopup(
              `<div style="font-size: 12px; line-height: 1.4;">
                <strong style="color: #10b981;">📍 Incident Location</strong><br/>
                ${geoData.area ? `<span>${geoData.area}, ${geoData.city}</span><br/>` : ''}
                <small style="color: #64748b;">${draggedLat}, ${draggedLng}</small>
              </div>`
            )
            .openPopup();
        } catch (err) {
          if (err?.name !== 'AbortError') {
            setLocationError('Unable to look up address for pinned coordinates.');
          }
        }
      });
    }

    if (popupText) {
      selectionMarkerRef.current.bindPopup(popupText).openPopup();
    }
  }, [onSelectCoordinates, safeReverseGeocode]);

  /**
   * Acquire real-time live GPS location
   */
  const handleDetectLiveLocation = useCallback(async (isInitialAutoDetect = false) => {
    setIsDetecting(true);
    setLocationError('');
    setStatusMessage('📡 Acquiring real-time GPS location...');

    try {
      const coords = await getCurrentGPSCoordinates({
        enableHighAccuracy: true,
        timeout: 12000,
      });

      const { lat, lng, accuracy } = coords;
      setStatusMessage(`Resolving address for ${lat}, ${lng}...`);

      // Fly map smoothly to the user's real-time location
      if (mapInstanceRef.current) {
        mapInstanceRef.current.flyTo([lat, lng], 16, {
          animate: true,
          duration: 1.2,
        });

        // Add or update live user blue dot
        const liveDotIcon = L.divIcon({
          className: 'live-user-dot',
          html: `<div class="live-user-dot"><div class="dot-core"></div><div class="dot-pulse"></div></div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });

        if (liveLocationMarkerRef.current) {
          liveLocationMarkerRef.current.setLatLng([lat, lng]);
        } else {
          liveLocationMarkerRef.current = L.marker([lat, lng], {
            icon: liveDotIcon,
            zIndexOffset: 100,
          }).addTo(mapInstanceRef.current);
          liveLocationMarkerRef.current.bindPopup(
            `<div style="font-size: 12px;"><strong>🔵 Your Live Location</strong><br/>Accuracy: ~${accuracy}m</div>`
          );
        }

        // Draw accuracy circle
        if (accuracyCircleRef.current) {
          accuracyCircleRef.current.setLatLng([lat, lng]);
          accuracyCircleRef.current.setRadius(accuracy || 30);
        } else {
          accuracyCircleRef.current = L.circle([lat, lng], {
            radius: accuracy || 30,
            color: '#3b82f6',
            fillColor: '#60a5fa',
            fillOpacity: 0.15,
            weight: 1.5,
          }).addTo(mapInstanceRef.current);
        }
      }

      // Reverse geocode to get real city, neighborhood & address
      const geoData = await safeReverseGeocode(lat, lng);
      if (geoData.isFallback && geoData.errorMessage && !isInitialAutoDetect) {
        setLocationError(geoData.errorMessage);
      }

      placeSelectionMarker(
        lat,
        lng,
        `<div style="font-size: 12px; line-height: 1.4;">
          <strong style="color: #10b981;">📍 Live GPS Detected</strong><br/>
          <span>${geoData.area ? `${geoData.area}, ` : ''}${geoData.city}</span><br/>
          <small style="color: #64748b;">Accurate to ~${accuracy}m</small>
        </div>`
      );

      setStatusMessage(`📍 Live GPS: ${geoData.area || geoData.city || `${lat}, ${lng}`}`);

      if (onSelectCoordinates) {
        onSelectCoordinates({ lat, lng }, geoData);
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      console.warn('[ReportMap] GPS detection warning:', err.message);
      if (!isInitialAutoDetect) {
        setLocationError(err.message || 'Unable to access your live location.');
      }
      setStatusMessage('Click map or search below to pick location');
    } finally {
      setIsDetecting(false);
    }
  }, [onSelectCoordinates, placeSelectionMarker, safeReverseGeocode]);

  /**
   * When user selects a place from the search dropdown
   */
  const handleSelectSearchResult = useCallback(async (result) => {
    setShowSearchResults(false);
    setSearchNotice('');
    setSearchFailed(false);
    setSearchQuery(result.name || result.area || result.city);

    const { lat, lng } = result;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([lat, lng], 16, {
        animate: true,
        duration: 1.0,
      });
    }

    setStatusMessage(`Selected: ${result.name}`);
    let geoData;
    try {
      geoData = await safeReverseGeocode(lat, lng);
    } catch {
      geoData = { area: result.area, city: result.city, address: result.displayName };
    }

    placeSelectionMarker(
      lat,
      lng,
      `<div style="font-size: 12px; line-height: 1.4;">
        <strong style="color: #10b981;">📍 ${result.name}</strong><br/>
        <span>${result.displayName.slice(0, 70)}...</span>
      </div>`
    );

    if (onSelectCoordinates) {
      onSelectCoordinates({ lat, lng }, geoData);
    }
  }, [onSelectCoordinates, placeSelectionMarker, safeReverseGeocode]);

  /**
   * Execute place search via locationService with AbortController cancellation
   */
  const executePlaceSearch = useCallback(async (queryText, autoSelectFirst = false) => {
    const trimmed = (queryText || '').trim();
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
      searchAbortRef.current = null;
    }

    if (trimmed.length < 2) {
      setSearchResults([]);
      setShowSearchResults(false);
      setSearchFailed(false);
      setSearchNotice(trimmed.length > 0 ? 'Enter at least 2 characters to search.' : '');
      return;
    }

    const controller = new AbortController();
    searchAbortRef.current = controller;

    setIsSearching(true);
    setSearchNotice('');
    setSearchFailed(false);
    try {
      const results = await searchPlaces(trimmed, { signal: controller.signal });
      setSearchResults(results);
      if (results.length === 0) {
        setShowSearchResults(true);
        setSearchNotice('No matching locations found. Try another locality or click the map.');
      } else if (autoSelectFirst && results.length === 1) {
        await handleSelectSearchResult(results[0]);
      } else {
        setShowSearchResults(true);
      }
    } catch (err) {
      if (err?.name === 'AbortError' || controller.signal.aborted) {
        return;
      }
      setSearchResults([]);
      setSearchFailed(true);
      setShowSearchResults(true);
      setSearchNotice(err.message || 'Unable to search places right now.');
    } finally {
      if (searchAbortRef.current === controller) {
        setIsSearching(false);
      }
    }
  }, [handleSelectSearchResult]);

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    setSearchNotice('');

    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }

    if (val.trim().length < 2) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    searchDebounceRef.current = setTimeout(() => {
      executePlaceSearch(val, false);
    }, 350);
  };

  const handleSearchSubmit = () => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }
    executePlaceSearch(searchQuery, false);
  };

  // Map Initialization Effect
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    // Initialize Leaflet Map
    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: selectedCoordinates ? 15 : 12,
      scrollWheelZoom: false,
    });

    // Add OpenStreetMap Free Tile Layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    mapInstanceRef.current = map;

    // Render markers for existing nearby complaints
    existingComplaints.forEach((item) => {
      if (item.coordinates && item.coordinates.lat && item.coordinates.lng) {
        const statusColors = {
          Pending: '#d97706',
          Assigned: '#0284c7',
          'In Progress': '#6d28d9',
          'Awaiting Verification': '#0f766e',
          Resolved: '#059669',
          Rejected: '#b91c1c',
        };
        const color = statusColors[item.status] || '#10b981';

        const customDotIcon = L.divIcon({
          className: 'custom-map-marker',
          html: `<div style="background-color: ${color}; width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 5px rgba(0,0,0,0.4);"></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });

        const marker = L.marker([item.coordinates.lat, item.coordinates.lng], {
          icon: customDotIcon,
        });
        marker.bindPopup(
          `<div style="font-size: 12px; line-height: 1.4;">
            <strong>${item.id}</strong><br/>
            <span>${item.garbageType}</span><br/>
            <span style="color: ${color}; font-weight: bold;">${item.status}</span><br/>
            <small>${item.location}</small>
          </div>`
        );
        marker.addTo(map);
      }
    });

    // Handle Map Clicks to Pin Location Anywhere
    map.on('click', async (e) => {
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));

      setStatusMessage('Detecting address for clicked spot...');
      placeSelectionMarker(lat, lng);

      try {
        // Perform real-time reverse geocode on clicked coordinates
        const geoData = await safeReverseGeocode(lat, lng);
        setStatusMessage(`Pinned: ${geoData.area || geoData.city || `${lat}, ${lng}`}`);
        if (geoData.isFallback && geoData.errorMessage) {
          setLocationError(geoData.errorMessage);
        } else {
          setLocationError('');
        }

        selectionMarkerRef.current
          .bindPopup(
            `<div style="font-size: 12px; line-height: 1.4;">
              <strong style="color: #10b981;">📍 Location Selected</strong><br/>
              <span>${geoData.area ? `${geoData.area}, ` : ''}${geoData.city}</span><br/>
              <small style="color: #64748b;">${lat}, ${lng}</small>
            </div>`
          )
          .openPopup();

        if (onSelectCoordinates) {
          onSelectCoordinates({ lat, lng }, geoData);
        }
      } catch (err) {
        if (err?.name !== 'AbortError') {
          setLocationError('Address lookup failed for clicked coordinates.');
        }
      }
    });

    // Invalidate map size after small delay so Leaflet renders all tiles properly
    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 250);

    // If no coordinates provided yet, automatically attempt real-time GPS detection
    if (!selectedCoordinates) {
      handleDetectLiveLocation(true);
    } else {
      placeSelectionMarker(selectedCoordinates.lat, selectedCoordinates.lng);
    }

    return () => {
      clearTimeout(resizeTimer);
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
      if (searchAbortRef.current) searchAbortRef.current.abort();
      if (reverseAbortRef.current) reverseAbortRef.current.abort();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []); // Run once on mount

  // Close search dropdown on outside click or Escape
  useEffect(() => {
    if (!showSearchResults) return;
    const handleOutside = (event) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setShowSearchResults(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setShowSearchResults(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [showSearchResults]);

  // Sync external coordinates update with map marker & pan
  useEffect(() => {
    if (!mapInstanceRef.current || !selectedCoordinates) return;
    const { lat, lng } = selectedCoordinates;

    placeSelectionMarker(lat, lng);

    // Pan map to new coordinates if not currently in bounds
    if (mapInstanceRef.current) {
      const currentCenter = mapInstanceRef.current.getCenter();
      const distance = Math.hypot(
        currentCenter.lat - lat,
        currentCenter.lng - lng
      );
      if (distance > 0.05) {
        mapInstanceRef.current.panTo([lat, lng]);
      }
    }
  }, [selectedCoordinates, placeSelectionMarker]);

  return (
    <div className="report-map-wrapper" style={{ marginTop: '16px', marginBottom: '20px' }}>
      {/* Header with Title and Legend */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '8px',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        <span
          style={{
            fontSize: '0.92rem',
            fontWeight: 700,
            color: 'var(--text-main)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <span>🗺️</span> Interactive City Map & Live GPS
        </span>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          Click anywhere, drag pin, or use GPS
        </span>
      </div>

      {/* Map Viewport Container */}
      <div
        style={{
          position: 'relative',
          borderRadius: 'var(--radius)',
          border: '1px solid var(--border)',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        {/* Floating Search Bar */}
        <div className="map-search-container" ref={searchContainerRef}>
          <div style={{ position: 'relative', display: 'flex', gap: '6px' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <span
                style={{
                  position: 'absolute',
                  left: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  fontSize: '0.85rem',
                  color: '#64748b',
                  pointerEvents: 'none',
                }}
              >
                🔍
              </span>
              <input
                type="text"
                className="map-search-input"
                placeholder="Search area, city, or landmark..."
                aria-label="Search map location"
                value={searchQuery}
                onChange={handleSearchChange}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSearchSubmit();
                  }
                }}
                onFocus={() => {
                  if (searchResults.length > 0 || searchNotice) setShowSearchResults(true);
                }}
              />
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleSearchSubmit}
              disabled={isSearching}
              style={{ minHeight: '36px', padding: '6px 12px', flexShrink: 0 }}
            >
              {isSearching ? '...' : 'Search'}
            </button>
          </div>

          {/* Autocomplete Dropdown */}
          {showSearchResults && (searchResults.length > 0 || searchNotice) && (
            <div className="map-search-results" role="listbox" aria-label="Place search results">
              {searchResults.length > 0 ? (
                searchResults.map((res, idx) => (
                  <button
                    key={`${res.lat}-${res.lng}-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={false}
                    className="map-search-item"
                    onClick={() => handleSelectSearchResult(res)}
                  >
                    <strong style={{ color: 'var(--dark)' }}>{res.name}</strong>
                    <span style={{ color: '#64748b', fontSize: '0.72rem' }}>
                      {res.displayName}
                    </span>
                  </button>
                ))
              ) : (
                <div className="map-search-item" style={{ cursor: 'default', color: 'var(--text-muted)', gap: '8px' }}>
                  <span>{searchNotice}</span>
                  {searchFailed && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handleSearchSubmit}
                      style={{ alignSelf: 'flex-start' }}
                    >
                      Retry Search
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Leaflet Map Box */}
        <div
          ref={mapContainerRef}
          style={{
            width: '100%',
            height: '290px',
            zIndex: 1,
          }}
        />

        {/* Live GPS Floating Action Button */}
        <button
          type="button"
          className="map-locate-fab"
          onClick={() => handleDetectLiveLocation(false)}
          disabled={isDetecting}
          title="Detect and center on your current real-time GPS coordinates"
        >
          {isDetecting ? (
            <>
              <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }}>⏳</span>
              <span>Acquiring GPS...</span>
            </>
          ) : (
            <>
              <span style={{ color: '#2563eb', fontSize: '1rem' }}>🎯</span>
              <span>Locate Me (Live GPS)</span>
            </>
          )}
        </button>

        {/* Status Pill Indicator */}
        {statusMessage && (
          <div className="map-status-pill" title={statusMessage}>
            <span style={{ color: '#10b981' }}>●</span>
            <span>{statusMessage}</span>
          </div>
        )}
      </div>

      {/* Permission / Location Error Notice */}
      {locationError && (
        <div
          style={{
            marginTop: '8px',
            padding: '8px 12px',
            borderRadius: '6px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            fontSize: '0.78rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>⚠️ {locationError}</span>
          <button
            type="button"
            onClick={() => handleDetectLiveLocation(false)}
            style={{
              background: 'none',
              border: 'none',
              color: '#b91c1c',
              fontWeight: 700,
              cursor: 'pointer',
              textDecoration: 'underline',
              fontSize: '0.78rem',
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Map Legend & Active Coordinates Footer */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '8px',
          fontSize: '0.75rem',
          color: 'var(--text-muted)',
          flexWrap: 'wrap',
          gap: '6px',
        }}
      >
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <span>📍 Incident Pin</span>
          <span>🔵 Live GPS Position</span>
          <span>🟠 Existing Complaints</span>
        </div>
        <div style={{ fontWeight: 600 }}>
          {selectedCoordinates
            ? `Selected: ${selectedCoordinates.lat}, ${selectedCoordinates.lng}`
            : 'Click on map or press "Locate Me"'}
        </div>
      </div>
    </div>
  );
}

export default ReportMap;
