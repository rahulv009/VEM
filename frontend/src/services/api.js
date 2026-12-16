import { DEFAULT_EVENT, FALLBACK_HALLS, generateBoothSlots } from '../data/fallbackHalls';
import { DEFAULT_STAFF_PHOTOS } from '../data/fallbackStalls';

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const LOCAL_EVENT_KEY = 'vem_local_event';
const LOCAL_USERS_KEY = 'vem_local_users';
const LOCAL_HALLS_KEY = 'vem_local_halls';
const LOCAL_INQUIRIES_KEY = 'vem_local_inquiries';

async function requestJson(path, options = {}) {
  const token = localStorage.getItem('vem_auth_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchEventConfig() {
  try {
    const data = await requestJson('/event');
    if (data.event) return data.event;
  } catch {
    // Local fallback
  }
  try {
    const saved = localStorage.getItem(LOCAL_EVENT_KEY);
    if (saved) return JSON.parse(saved);
  } catch {
    // ignore
  }
  return DEFAULT_EVENT;
}

export async function updateEventConfig(updates) {
  try {
    const data = await requestJson('/event', {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    if (data.event) return data.event;
  } catch {
    // Local fallback
  }
  const current = await fetchEventConfig();
  const next = { ...current, ...updates };
  try {
    localStorage.setItem(LOCAL_EVENT_KEY, JSON.stringify(next));
  } catch {
    throw new Error('The logo or banner image is too large to save. Please use a smaller image or paste an image link.');
  }
  return next;
}

export async function fetchHalls() {
  try {
    const data = await requestJson('/halls');
    if (Array.isArray(data.halls) && data.halls.length > 0) {
      return data.halls;
    }
  } catch {
    // Local fallback
  }
  try {
    const saved = localStorage.getItem(LOCAL_HALLS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return withDefaultStaffPhotos(parsed);
    }
  } catch {
    // ignore
  }
  return FALLBACK_HALLS;
}

// Halls saved in this browser before staff photos existed get the demo photos too
// (a photo the host removed is saved as '' and stays removed).
function withDefaultStaffPhotos(halls) {
  return halls.map((h) => ({
    ...h,
    stalls: (h.stalls || []).map((s) =>
      s.staffPhoto === undefined && DEFAULT_STAFF_PHOTOS[s.id] ? { ...s, ...DEFAULT_STAFF_PHOTOS[s.id] } : s
    ),
  }));
}

function saveLocalHalls(halls) {
  localStorage.setItem(LOCAL_HALLS_KEY, JSON.stringify(halls));
  return halls;
}

export async function createHallApi(hallInput) {
  try {
    const data = await requestJson('/halls', {
      method: 'POST',
      body: JSON.stringify(hallInput),
    });
    if (data.hall) return data.hall;
  } catch {
    // Local fallback
  }
  const halls = await fetchHalls();
  const stallCount = Math.max(2, Math.min(12, Number(hallInput.stallCount) || 6));
  const standardPrice = Number(hallInput.standardPrice) || 5000;
  const premiumPrice = Number(hallInput.premiumPrice) || 10000;
  const layoutType = hallInput.layoutType || 'aisle';
  const hallTheme = hallInput.hallTheme || 'convention';
  const hallId = `hall-${Date.now()}`;
  const hallTitle = hallInput.name.trim();

  const generatedStalls = generateBoothSlots(
    stallCount,
    hallTitle,
    standardPrice,
    premiumPrice,
    layoutType
  ).map((s) => ({ ...s, hallId }));

  const newHall = {
    id: hallId,
    name: hallTitle,
    subtitle: hallInput.subtitle?.trim() || `${stallCount} Custom Stalls`,
    hallTheme,
    layoutType,
    trackColor: hallInput.trackColor || '#1e3a5f',
    domeBgColor: hallInput.domeBgColor || '#1d242d',
    standardPrice,
    premiumPrice,
    stalls: generatedStalls,
  };
  saveLocalHalls([...halls, newHall]);
  return newHall;
}

export async function applyFairTemplateApi(eventData, hallsData) {
  localStorage.setItem(LOCAL_EVENT_KEY, JSON.stringify(eventData));
  saveLocalHalls(hallsData);
  return { event: eventData, halls: hallsData };
}

export async function deleteHallApi(hallId) {
  try {
    await requestJson(`/halls/${hallId}`, { method: 'DELETE' });
  } catch {
    // Local fallback
  }
  const halls = await fetchHalls();
  const next = halls.filter((h) => h.id !== hallId);
  saveLocalHalls(next);
  return next;
}

export async function bookStallApi({
  stallId,
  exhibitorEmail,
  brandName,
  category,
  sportType,
  accentHex,
  paymentMethod,
}) {
  try {
    const data = await requestJson(`/stalls/${stallId}/book`, {
      method: 'POST',
      body: JSON.stringify({
        exhibitorEmail,
        brandName,
        category,
        sportType,
        accentHex,
        paymentMethod,
      }),
    });
    if (data.stall) return data.stall;
  } catch {
    // Local fallback
  }

  const halls = await fetchHalls();
  let bookedStall = null;
  const nextHalls = halls.map((h) => ({
    ...h,
    stalls: h.stalls.map((s) => {
      if (s.id === stallId) {
        bookedStall = {
          ...s,
          name: brandName.trim(),
          category: category?.trim() || 'Featured Brand',
          sportType: sportType || s.sportType || 'running',
          accentHex: accentHex || s.accentHex || '#2563eb',
          status: 'booked',
          exhibitorEmail: (exhibitorEmail || '').trim().toLowerCase(),
          paymentMethod: paymentMethod || 'UPI / Card',
          bookedAt: new Date().toISOString(),
          overview: `Welcome to ${brandName.trim()}! Explore our products and connect with our booth team.`,
          repNote: `“Welcome to ${brandName.trim()}! Feel free to ask us anything.”`,
        };
        return bookedStall;
      }
      return s;
    }),
  }));
  saveLocalHalls(nextHalls);
  return bookedStall;
}

export async function updateStallDetails(stallId, updates) {
  try {
    const data = await requestJson(`/stalls/${stallId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    if (data.stall) return data.stall;
  } catch {
    // Local fallback
  }

  const halls = await fetchHalls();
  let updatedStall = null;
  const nextHalls = halls.map((h) => ({
    ...h,
    stalls: h.stalls.map((s) => {
      if (s.id === stallId) {
        updatedStall = { ...s, ...updates };
        return updatedStall;
      }
      return s;
    }),
  }));
  try {
    saveLocalHalls(nextHalls);
  } catch {
    throw new Error('This browser has no room left to save that. Please use a smaller staff photo, or remove photos from other stalls.');
  }
  return updatedStall;
}

export async function submitInquiryApi({ stallId, stallName, visitorName, message }) {
  try {
    const data = await requestJson(`/stalls/${stallId}/inquiries`, {
      method: 'POST',
      body: JSON.stringify({ visitorName, message }),
    });
    if (data.inquiry) return data.inquiry;
  } catch {
    // Local fallback
  }
  const existing = JSON.parse(localStorage.getItem(LOCAL_INQUIRIES_KEY) || '[]');
  const inquiry = {
    id: `inq-${Date.now()}`,
    stallId,
    stallName,
    visitorName: visitorName || 'Guest Visitor',
    message: message.trim(),
    createdAt: new Date().toISOString(),
  };
  localStorage.setItem(LOCAL_INQUIRIES_KEY, JSON.stringify([inquiry, ...existing]));
  return inquiry;
}

export async function fetchInquiriesApi(stallId) {
  try {
    const query = stallId ? `?stallId=${encodeURIComponent(stallId)}` : '';
    const data = await requestJson(`/inquiries${query}`);
    if (Array.isArray(data.inquiries)) return data.inquiries;
  } catch {
    // Local fallback
  }
  const existing = JSON.parse(localStorage.getItem(LOCAL_INQUIRIES_KEY) || '[]');
  return stallId ? existing.filter((i) => i.stallId === stallId) : existing;
}

async function resolveAssignedStall(email, fallbackId) {
  const halls = await fetchHalls();
  const normalized = (email || '').trim().toLowerCase();
  const matched = halls
    .flatMap((h) => h.stalls)
    .find((s) => s.exhibitorEmail && s.exhibitorEmail.toLowerCase() === normalized);
  return matched?.id || fallbackId || null;
}

export async function signUpApi({ name, email, password, role }) {
  try {
    return await requestJson('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role }),
    });
  } catch (err) {
    if (!err.message.includes('400') && !err.message.includes('409')) {
      const users = JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]');
      if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
        throw new Error('An account with this email already exists.');
      }
      const linkedStallId = role === 'exhibitor' ? await resolveAssignedStall(email, null) : null;

      const newUser = {
        id: `user-${Date.now()}`,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role: role || 'visitor',
        assignedStallId: linkedStallId,
      };
      users.push(newUser);
      localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
      const { password: _, ...safeUser } = newUser;
      return { user: safeUser, token: `local-token-${newUser.id}` };
    }
    throw err;
  }
}

export async function signInApi({ email, password }) {
  try {
    return await requestJson('/auth/signin', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  } catch (err) {
    if (!err.message.includes('401') && !err.message.includes('400')) {
      const users = JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]');
      const match = users.find(
        (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
      );
      if (!match) {
        throw new Error('Invalid email or password.');
      }
      if (match.role === 'exhibitor') {
        match.assignedStallId = await resolveAssignedStall(match.email, match.assignedStallId);
      }
      const { password: _, ...safeUser } = match;
      return { user: safeUser, token: `local-token-${match.id}` };
    }
    throw err;
  }
}
