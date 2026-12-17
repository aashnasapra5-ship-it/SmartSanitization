// Authentication & Session Service (Phase 3 local store; connected to REST API in Phase 7)

import { ROLES, mockEmployees } from '../data/mockData';

const USERS_STORAGE_KEY = 'smartsanitization_users';
const SESSION_STORAGE_KEY = 'smartsanitization_session';
const SIMULATED_DELAY_MS = 250;

/**
 * Hash a password with a per-user salt using Web Crypto SHA-256.
 * Plain-text passwords are never stored in user records.
 */
async function hashPassword(password, salt) {
  const input = `${salt}:${password}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(input);
    const buffer = await window.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  // Deterministic non-plaintext fallback for restricted test environments
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a-${(hash >>> 0).toString(16)}`;
}

function generateSalt() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash: _hash, passwordSalt: _salt, ...safeUser } = user;
  return safeUser;
}

function readUsers() {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeUsers(users) {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

const MUNICIPAL_JURISDICTION_DEFAULTS = {
  'MUN-201': {
    assignedCity: 'Bangalore',
    authorizedAreas: [
      'Koramangala',
      'Indiranagar',
      'HSR Layout',
      'Jayanagar',
      'BTM Layout',
      'Whitefield',
      'Hebbal',
      'MG Road',
    ],
  },
  'MUN-202': {
    assignedCity: 'Chennai',
    authorizedAreas: ['Adyar', 'T. Nagar', 'Anna Nagar'],
  },
};

const CITY_DEFAULT_AREAS = {
  bangalore: MUNICIPAL_JURISDICTION_DEFAULTS['MUN-201'].authorizedAreas,
  chennai: MUNICIPAL_JURISDICTION_DEFAULTS['MUN-202'].authorizedAreas,
};

function migrateMunicipalUser(user) {
  if (!user || user.role !== ROLES.MUNICIPAL) {
    return { user, changed: false };
  }

  const preset = MUNICIPAL_JURISDICTION_DEFAULTS[user.id] || null;
  const hasValidCity =
    typeof user.assignedCity === 'string' && user.assignedCity.trim().length > 0;
  const validExistingAreas = Array.isArray(user.authorizedAreas)
    ? user.authorizedAreas.filter((area) => typeof area === 'string' && area.trim().length > 0)
    : [];
  const hasValidAreas = validExistingAreas.length > 0;

  let nextCity = user.assignedCity;
  let nextAreas = user.authorizedAreas;
  let changed = false;

  if (!hasValidCity && preset?.assignedCity) {
    nextCity = preset.assignedCity;
    changed = true;
  }

  if (!hasValidAreas) {
    const cityKey = typeof nextCity === 'string' ? nextCity.trim().toLowerCase() : '';
    const fallbackAreas = preset?.authorizedAreas || CITY_DEFAULT_AREAS[cityKey] || null;
    if (fallbackAreas && fallbackAreas.length > 0) {
      nextAreas = [...fallbackAreas];
      changed = true;
    }
  }

  if (!changed) {
    return { user, changed: false };
  }

  return {
    user: {
      ...user,
      assignedCity: nextCity,
      authorizedAreas: nextAreas,
    },
    changed: true,
  };
}

async function ensureSeedUsers() {
  const existing = readUsers();
  if (existing && existing.length > 0) {
    let changed = false;
    const upgraded = existing.map((u) => {
      const migrated = migrateMunicipalUser(u);
      if (migrated.changed) {
        changed = true;
      }
      return migrated.user;
    });
    if (changed) writeUsers(upgraded);
    return upgraded;
  }

  const demoAccounts = [
    {
      id: 'CIT-101',
      fullName: 'Aarav Sharma',
      email: 'citizen@smartsanitization.gov.in',
      phone: '9876543210',
      address: '14th Cross, Koramangala 5th Block, Bangalore',
      role: ROLES.CITIZEN,
      seedSecret: 'Citizen@123',
      createdAt: '2024-08-01T08:00:00.000Z',
    },
    {
      id: 'CIT-102',
      fullName: 'Priya Nair',
      email: 'priya.citizen@smartsanitization.gov.in',
      phone: '9876501234',
      address: '100 Feet Road, Indiranagar, Bangalore',
      role: ROLES.CITIZEN,
      seedSecret: 'Citizen@123',
      createdAt: '2024-08-02T09:00:00.000Z',
    },
    {
      id: 'MUN-201',
      fullName: 'Meera Deshmukh',
      email: 'officer@smartsanitization.gov.in',
      phone: '9800112233',
      address: 'Municipal Sanitation Headquarters, Bangalore',
      department: 'Solid Waste Management Department',
      jurisdiction: 'Bangalore Municipal Zone',
      ...MUNICIPAL_JURISDICTION_DEFAULTS['MUN-201'],
      role: ROLES.MUNICIPAL,
      seedSecret: 'Officer@123',
      createdAt: '2024-07-15T08:00:00.000Z',
    },
    {
      id: 'MUN-202',
      fullName: 'Karthik Rajan',
      email: 'chennai.officer@smartsanitization.gov.in',
      phone: '9800223344',
      address: 'Sanitation Zonal Office, Chennai',
      department: 'Solid Waste Management Department',
      jurisdiction: 'Chennai Municipal Zone',
      ...MUNICIPAL_JURISDICTION_DEFAULTS['MUN-202'],
      role: ROLES.MUNICIPAL,
      seedSecret: 'Officer@123',
      createdAt: '2024-07-16T08:00:00.000Z',
    },
    ...mockEmployees.map((emp) => ({
      id: emp.id,
      fullName: emp.name,
      email: emp.email,
      phone: emp.phone,
      address: `${emp.area} Sanitation Ward Office`,
      assignedArea: emp.area,
      vehicle: emp.vehicle,
      availability: emp.availability,
      role: ROLES.EMPLOYEE,
      seedSecret: 'Employee@123',
      createdAt: '2024-07-20T08:00:00.000Z',
    })),
  ];

  const hashedSeedUsers = await Promise.all(
    demoAccounts.map(async ({ seedSecret, ...user }) => {
      const passwordSalt = generateSalt();
      const passwordHash = await hashPassword(seedSecret, passwordSalt);
      return { ...user, passwordSalt, passwordHash };
    })
  );

  writeUsers(hashedSeedUsers);
  return hashedSeedUsers;
}

function saveSession(user) {
  const token = `ss-session-${user.id}-${Date.now().toString(36)}`;
  const session = { user: sanitizeUser(user), token };
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  return session;
}

export async function loginUser({ email, password, expectedRole }) {
  await new Promise((resolve) => setTimeout(resolve, SIMULATED_DELAY_MS));

  const normalizedEmail = (email || '').trim().toLowerCase();
  if (!normalizedEmail || !password) {
    throw new Error('Please enter both email and password.');
  }

  const users = await ensureSeedUsers();
  const user = users.find((u) => u.email.toLowerCase() === normalizedEmail);

  if (!user) {
    throw new Error('Invalid email or password.');
  }

  const computedHash = await hashPassword(password, user.passwordSalt);
  if (computedHash !== user.passwordHash) {
    throw new Error('Invalid email or password.');
  }

  if (expectedRole && user.role !== expectedRole) {
    const roleNames = {
      [ROLES.CITIZEN]: 'Citizen',
      [ROLES.MUNICIPAL]: 'Municipal Officer',
      [ROLES.EMPLOYEE]: 'Sanitation Employee',
    };
    throw new Error(
      `This account is registered as a ${roleNames[user.role]}. Please switch to the ${roleNames[user.role]} login tab.`
    );
  }

  return saveSession(user);
}

export async function registerCitizen({
  fullName,
  email,
  phone,
  password,
  confirmPassword,
  address,
}) {
  await new Promise((resolve) => setTimeout(resolve, SIMULATED_DELAY_MS));

  const cleanName = (fullName || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPhone = (phone || '').trim();
  const cleanAddress = (address || '').trim();

  if (cleanName.length < 2) {
    throw new Error('Full name must be at least 2 characters.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (!/^[0-9+\-\s]{8,15}$/.test(cleanPhone)) {
    throw new Error('Please enter a valid phone number.');
  }
  if (!password || password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }
  if (password !== confirmPassword) {
    throw new Error('Password and confirm password do not match.');
  }
  if (cleanAddress.length < 5) {
    throw new Error('Please enter your complete residential address.');
  }

  const users = await ensureSeedUsers();
  if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    throw new Error('An account with this email already exists. Please log in.');
  }

  const passwordSalt = generateSalt();
  const passwordHash = await hashPassword(password, passwordSalt);

  const newCitizen = {
    id: `CIT-${Date.now().toString(36).toUpperCase()}`,
    fullName: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    address: cleanAddress,
    role: ROLES.CITIZEN,
    passwordSalt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  writeUsers([...users, newCitizen]);
  return saveSession(newCitizen);
}

export async function restoreAuthSession() {
  const raw = localStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    if (!parsed?.user?.id || !parsed?.token) return null;

    const users = await ensureSeedUsers();
    const freshUser = users.find((u) => u.id === parsed.user.id);
    if (!freshUser) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }

    const safeUser = sanitizeUser(freshUser);
    const updatedSession = { user: safeUser, token: parsed.token };
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(updatedSession));
    return updatedSession;
  } catch {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }
}

export async function logoutUser() {
  localStorage.removeItem(SESSION_STORAGE_KEY);
  return true;
}

export async function updateCurrentUserProfile(userId, updates) {
  await new Promise((resolve) => setTimeout(resolve, SIMULATED_DELAY_MS));

  const users = await ensureSeedUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) {
    throw new Error('Authenticated user record not found.');
  }

  const current = users[idx];
  const updatedUser = {
    ...current,
    fullName: updates.fullName ? updates.fullName.trim() : current.fullName,
    phone: updates.phone ? updates.phone.trim() : current.phone,
    address: updates.address ? updates.address.trim() : current.address,
    updatedAt: new Date().toISOString(),
  };

  users[idx] = updatedUser;
  writeUsers(users);

  return saveSession(updatedUser);
}

export const DEMO_ACCOUNTS = [
  {
    role: ROLES.CITIZEN,
    label: 'Citizen Demo',
    email: 'citizen@smartsanitization.gov.in',
    secret: 'Citizen@123',
  },
  {
    role: ROLES.MUNICIPAL,
    label: 'Municipal Officer Demo',
    email: 'officer@smartsanitization.gov.in',
    secret: 'Officer@123',
  },
  {
    role: ROLES.EMPLOYEE,
    label: 'Sanitation Employee Demo',
    email: 'employee@smartsanitization.gov.in',
    secret: 'Employee@123',
  },
];
