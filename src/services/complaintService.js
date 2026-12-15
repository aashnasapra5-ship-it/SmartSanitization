// Complaint Service

import { mockComplaints } from '../data/mockData';

const STORAGE_KEY = 'smartsanitization_complaints';
const SIMULATED_LATENCY_MS = 450; // realistic mock network delay

// Controlled flag to simulate network failure on demand (for testing error UI)
let simulateNetworkError = false;

export function setSimulateNetworkError(shouldError) {
  simulateNetworkError = shouldError;
}

export function isSimulatingNetworkError() {
  return simulateNetworkError;
}

/**
 * Safely read raw complaints from localStorage with JSON parse protection.
 */
function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch (error) {
    console.warn('[ComplaintService] Corrupted localStorage data encountered. Resetting...', error);
    return null;
  }
}

/**
 * Safely write complaints array to localStorage with quota error surfacing.
 */
function writeStorage(complaints) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints));
    return true;
  } catch (error) {
    console.error('[ComplaintService] Failed to write to localStorage:', error);
    if (error && (error.name === 'QuotaExceededError' || error.code === 22)) {
      throw new Error(
        'Browser storage limit reached. Please upload a smaller image or clear old records.'
      );
    }
    throw new Error('Failed to save complaint data to browser storage.');
  }
}

/**
 * Generate a unique complaint ID: SS-YYYYMMDD-XXXX
 */
export function generateComplaintId() {
  const date = new Date();
  const datePart =
    date.getFullYear().toString() +
    String(date.getMonth() + 1).padStart(2, '0') +
    String(date.getDate()).padStart(2, '0');
  const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `SS-${datePart}-${randomPart}`;
}

/**
 * Mock API: Fetch all complaints asynchronously
 * Returns Promise<Complaint[]>
 */
export function fetchComplaints() {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (simulateNetworkError) {
        reject(new Error('Simulated Network Error: Failed to fetch complaints from municipal server.'));
        return;
      }

      let stored = readStorage();
      if (!stored || stored.length === 0) {
        // First-time seed
        stored = [...mockComplaints];
        writeStorage(stored);
      } else {
        // Backfill citizenId / assignedEmployeeId on initial seed records if missing from earlier version
        let updated = false;
        const seedById = new Map(mockComplaints.map((m) => [m.id, m]));
        stored = stored.map((item) => {
          const seed = seedById.get(item.id);
          if (seed && !item.citizenId) {
            updated = true;
            return {
              ...seed,
              ...item,
              citizenId: seed.citizenId,
              citizenName: seed.citizenName,
              assignedEmployeeId: item.assignedEmployeeId ?? seed.assignedEmployeeId,
            };
          }
          return item;
        });
        if (updated) writeStorage(stored);
      }
      resolve(stored);
    }, SIMULATED_LATENCY_MS);
  });
}

/**
 * Mock API: Fetch a single complaint by ID
 * Returns Promise<Complaint | null>
 */
export function fetchComplaintById(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (simulateNetworkError) {
        reject(new Error(`Simulated Network Error: Failed to retrieve complaint ${id}.`));
        return;
      }

      const stored = readStorage() || mockComplaints;
      const found = stored.find(
        (c) => c.id.trim().toUpperCase() === id.trim().toUpperCase()
      ) || null;
      resolve(found);
    }, SIMULATED_LATENCY_MS);
  });
}

function normalizeAreaText(text) {
  return (text || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function getDistanceMeters(coordA, coordB) {
  if (!coordA?.lat || !coordA?.lng || !coordB?.lat || !coordB?.lng) return Infinity;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(coordB.lat - coordA.lat);
  const dLng = toRad(coordB.lng - coordA.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(coordA.lat)) * Math.cos(toRad(coordB.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findActiveAreaDuplicate(existingList, { location, city, coordinates }) {
  const targetArea = normalizeAreaText(location);
  const targetCity = normalizeAreaText(city);

  return (existingList || []).find((item) => {
    if (item.status === 'Resolved') return false;
    const sameAreaAndCity =
      targetArea &&
      targetCity &&
      normalizeAreaText(item.location) === targetArea &&
      normalizeAreaText(item.city) === targetCity;
    const withinSameSpot =
      coordinates && item.coordinates && getDistanceMeters(coordinates, item.coordinates) <= 150;
    return sameAreaAndCity || withinSameSpot;
  }) || null;
}

const VALID_TRANSITIONS = {
  Pending: ['Pending', 'Assigned'],
  Assigned: ['Assigned', 'In Progress'],
  'In Progress': ['In Progress', 'Awaiting Verification', 'Assigned'],
  'Awaiting Verification': ['Awaiting Verification', 'Resolved', 'In Progress', 'Rejected'],
  Rejected: ['Rejected', 'In Progress', 'Awaiting Verification'],
  Resolved: ['Resolved'],
};

/**
 * Mock API: Submit a new complaint
 * Returns Promise<Complaint>
 */
export function createComplaint(complaintData) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (simulateNetworkError) {
        reject(new Error('Simulated Network Error: Municipal server rejected the complaint submission.'));
        return;
      }

      // Input validation guard
      if (!complaintData.description || complaintData.description.trim().length < 10) {
        reject(new Error('Validation failed: Description must be at least 10 characters long.'));
        return;
      }

      const existing = readStorage() || [...mockComplaints];
      const duplicate = findActiveAreaDuplicate(existing, {
        location: complaintData.location,
        city: complaintData.city,
        coordinates: complaintData.coordinates,
      });

      if (duplicate) {
        reject(
          new Error(
            `An active garbage complaint for "${duplicate.location}, ${duplicate.city}" is already registered (${duplicate.id} — ${duplicate.status}). Only one active complaint per area is accepted until the existing issue is resolved.`
          )
        );
        return;
      }

      const newId = complaintData.id || generateComplaintId();

      const newComplaint = {
        id: newId,
        citizenId: complaintData.citizenId || null,
        citizenName: complaintData.citizenName || null,
        image: complaintData.image || null,
        garbageType: complaintData.garbageType || 'Mixed Waste',
        priority: complaintData.priority || 'medium',
        description: complaintData.description.trim(),
        location: complaintData.location ? complaintData.location.trim() : 'Local Area',
        city: complaintData.city ? complaintData.city.trim() : 'Local Municipality',
        address: complaintData.address ? complaintData.address.trim() : '',
        coordinates: complaintData.coordinates || null,
        status: 'Pending',
        assignedEmployeeId: null,
        assignedEmployee: null,
        vehicle: null,
        createdAt: new Date().toISOString(),
        afterImage: null,
        completionNote: null,
        rejectionReason: null,
      };

      const updated = [newComplaint, ...existing];
      try {
        writeStorage(updated);
      } catch (storageError) {
        reject(storageError);
        return;
      }
      resolve(newComplaint);
    }, SIMULATED_LATENCY_MS + 100);
  });
}

/**
 * Mock API: Update an existing complaint (Status or Worker Assignment)
 * Returns Promise<Complaint>
 */
export function updateComplaint(id, updates) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (simulateNetworkError) {
        reject(new Error(`Simulated Network Error: Failed to update complaint ${id}.`));
        return;
      }

      const existing = readStorage() || [...mockComplaints];
      const index = existing.findIndex(
        (c) => c.id.trim().toUpperCase() === id.trim().toUpperCase()
      );

      if (index === -1) {
        reject(new Error(`Complaint with ID ${id} was not found.`));
        return;
      }

      const current = existing[index];
      const nextStatus = updates.status || current.status;
      const allowedNext = VALID_TRANSITIONS[current.status] || [nextStatus];

      if (!allowedNext.includes(nextStatus)) {
        reject(new Error(`Invalid status transition from "${current.status}" to "${nextStatus}".`));
        return;
      }

      if (nextStatus === 'Assigned') {
        const targetEmp = updates.assignedEmployee ?? current.assignedEmployee;
        const targetVeh = updates.vehicle ?? current.vehicle;
        if (!targetEmp || !targetVeh) {
          reject(new Error('Assigning a complaint requires both an employee and a collection vehicle.'));
          return;
        }
      }

      if (nextStatus === 'Awaiting Verification') {
        const proofImage = updates.afterImage ?? current.afterImage;
        if (!proofImage) {
          reject(new Error('An after-cleaning photograph is required before requesting verification.'));
          return;
        }
      }

      const now = new Date().toISOString();
      const timestamps = {};
      if (nextStatus === 'Assigned' && !current.assignedAt) timestamps.assignedAt = now;
      if (nextStatus === 'In Progress') timestamps.inProgressAt = now;
      if (nextStatus === 'Awaiting Verification') timestamps.submittedForVerificationAt = now;
      if (nextStatus === 'Resolved') timestamps.resolvedAt = now;
      if (updates.rejectionReason) timestamps.rejectedAt = now;

      const updatedRecord = {
        ...current,
        ...updates,
        ...timestamps,
        status: nextStatus,
        updatedAt: now,
      };

      existing[index] = updatedRecord;
      try {
        writeStorage(existing);
      } catch (storageError) {
        reject(storageError);
        return;
      }
      resolve(updatedRecord);
    }, SIMULATED_LATENCY_MS);
  });
}

/**
 * Mock API: Reset data back to default mockComplaints
 */
export function resetMockData() {
  return new Promise((resolve) => {
    setTimeout(() => {
      writeStorage(mockComplaints);
      resolve([...mockComplaints]);
    }, 200);
  });
}
