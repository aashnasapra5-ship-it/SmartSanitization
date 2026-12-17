import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// Mock Leaflet for JSDOM environment so map components mount cleanly without layout engines
vi.mock('leaflet', () => {
  const createChainableLayer = () => {
    const layer = {
      addTo: vi.fn(() => layer),
      bindPopup: vi.fn(() => layer),
      openPopup: vi.fn(() => layer),
      setLatLng: vi.fn(() => layer),
      setRadius: vi.fn(() => layer),
      on: vi.fn(() => layer),
      getLatLng: vi.fn(() => ({ lat: 12.9352, lng: 77.6245 })),
    };
    return layer;
  };

  const createMockMap = () => ({
    on: vi.fn(),
    flyTo: vi.fn(),
    panTo: vi.fn(),
    invalidateSize: vi.fn(),
    remove: vi.fn(),
    getCenter: vi.fn(() => ({ lat: 12.9352, lng: 77.6245 })),
  });

  return {
    default: {
      map: vi.fn(() => createMockMap()),
      tileLayer: vi.fn(() => createChainableLayer()),
      marker: vi.fn(() => createChainableLayer()),
      circle: vi.fn(() => createChainableLayer()),
      divIcon: vi.fn(() => ({})),
    },
  };
});

beforeEach(() => {
  localStorage.clear();

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query) => ({
      matches: query.includes('min-width') ? window.innerWidth >= 960 : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  window.scrollTo = vi.fn();

  if (!navigator.clipboard) {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
  }
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
