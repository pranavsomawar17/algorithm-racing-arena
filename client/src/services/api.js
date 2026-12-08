const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function getToken() {
  return localStorage.getItem('arena_token');
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.details = data.errors || null;
    throw error;
  }
  return data;
}

export const authApi = {
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/auth/me'),
  updateProfile: (payload) =>
    request('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  getPlayerProfile: (username) => request(`/auth/profile/${encodeURIComponent(username)}`),
};

export const challengesApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/challenges${qs ? `?${qs}` : ''}`);
  },
  getById: (id) => request(`/challenges/${id}`),
};

export const roomsApi = {
  listPublic: () => request('/rooms'),
  create: (payload) => request('/rooms', { method: 'POST', body: JSON.stringify(payload) }),
  get: (code) => request(`/rooms/${encodeURIComponent(code)}`),
  join: (code) => request(`/rooms/${encodeURIComponent(code)}/join`, { method: 'POST' }),
  leave: (code) => request(`/rooms/${encodeURIComponent(code)}/leave`, { method: 'POST' }),
  ready: (code, isReady) =>
    request(`/rooms/${encodeURIComponent(code)}/ready`, {
      method: 'POST',
      body: JSON.stringify({ isReady }),
    }),
  start: (code) => request(`/rooms/${encodeURIComponent(code)}/start`, { method: 'POST' }),
  cancel: (code) => request(`/rooms/${encodeURIComponent(code)}/cancel`, { method: 'POST' }),
  runTests: (code, payload) =>
    request(`/rooms/${encodeURIComponent(code)}/run`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  submitSolution: (code, payload) =>
    request(`/rooms/${encodeURIComponent(code)}/submit`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getSubmissions: (code) => request(`/rooms/${encodeURIComponent(code)}/submissions`),
};

export const adminApi = {
  overview: () => request('/admin/overview'),
  users: () => request('/admin/users'),
  updateUser: (id, payload) =>
    request(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  challenges: () => request('/admin/challenges'),
  createChallenge: (payload) =>
    request('/admin/challenges', { method: 'POST', body: JSON.stringify(payload) }),
  updateChallenge: (id, payload) =>
    request(`/admin/challenges/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  cancelRoom: (code) =>
    request(`/admin/rooms/${encodeURIComponent(code)}/cancel`, { method: 'POST' }),
};
