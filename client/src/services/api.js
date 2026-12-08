import { isDemoMode } from '../demo/demoConfig';
import { demoApi } from '../demo/demoStore';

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
    isDemoMode()
      ? demoApi.auth.register(payload)
      : request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    isDemoMode()
      ? demoApi.auth.login(payload)
      : request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => (isDemoMode() ? demoApi.auth.me() : request('/auth/me')),
  updateProfile: (payload) =>
    isDemoMode()
      ? demoApi.auth.updateProfile(payload)
      : request('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  getPlayerProfile: (username) =>
    isDemoMode()
      ? demoApi.auth.me().then((d) => ({ success: true, profile: d.user }))
      : request(`/auth/profile/${encodeURIComponent(username)}`),
};

export const challengesApi = {
  list: (params = {}) => {
    if (isDemoMode()) return demoApi.challenges.list(params);
    const qs = new URLSearchParams(params).toString();
    return request(`/challenges${qs ? `?${qs}` : ''}`);
  },
  getById: (id) =>
    isDemoMode()
      ? demoApi.challenges.list().then((d) => ({ success: true, challenge: d.challenges.find((c) => c.id === id) || d.challenges[0] }))
      : request(`/challenges/${id}`),
};

export const roomsApi = {
  listPublic: () => (isDemoMode() ? demoApi.rooms.listPublic() : request('/rooms')),
  create: (payload) =>
    isDemoMode()
      ? demoApi.rooms.create(payload)
      : request('/rooms', { method: 'POST', body: JSON.stringify(payload) }),
  get: (code) =>
    isDemoMode()
      ? demoApi.rooms.join(code)
      : request(`/rooms/${encodeURIComponent(code)}`),
  join: (code) =>
    isDemoMode()
      ? demoApi.rooms.join(code)
      : request(`/rooms/${encodeURIComponent(code)}/join`, { method: 'POST' }),
  leave: (code) =>
    isDemoMode()
      ? demoApi.rooms.leave(code)
      : request(`/rooms/${encodeURIComponent(code)}/leave`, { method: 'POST' }),
  ready: (code, isReady) =>
    isDemoMode()
      ? demoApi.rooms.ready(code, isReady)
      : request(`/rooms/${encodeURIComponent(code)}/ready`, {
          method: 'POST',
          body: JSON.stringify({ isReady }),
        }),
  start: (code) =>
    isDemoMode()
      ? demoApi.rooms.start(code)
      : request(`/rooms/${encodeURIComponent(code)}/start`, { method: 'POST' }),
  cancel: (code) =>
    isDemoMode()
      ? demoApi.rooms.cancel(code)
      : request(`/rooms/${encodeURIComponent(code)}/cancel`, { method: 'POST' }),
  runTests: (code, payload) =>
    isDemoMode()
      ? demoApi.rooms.submitOrRun(code, { ...payload, isRunOnly: true }).then((result) => ({ success: true, result }))
      : request(`/rooms/${encodeURIComponent(code)}/run`, {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
  submitSolution: (code, payload) =>
    isDemoMode()
      ? demoApi.rooms.submitOrRun(code, { ...payload, isRunOnly: false }).then((submission) => ({ success: true, submission }))
      : request(`/rooms/${encodeURIComponent(code)}/submit`, {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
  getSubmissions: (code) =>
    isDemoMode()
      ? demoApi.rooms.getSubmissions(code).then((submissions) => ({ success: true, submissions }))
      : request(`/rooms/${encodeURIComponent(code)}/submissions`),
};

export const adminApi = {
  overview: () => (isDemoMode() ? demoApi.admin.overview() : request('/admin/overview')),
  users: () => (isDemoMode() ? demoApi.admin.users() : request('/admin/users')),
  updateUser: (id, payload) =>
    isDemoMode()
      ? demoApi.auth.me()
      : request(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  challenges: () => (isDemoMode() ? demoApi.admin.challenges() : request('/admin/challenges')),
  createChallenge: (payload) =>
    request('/admin/challenges', { method: 'POST', body: JSON.stringify(payload) }),
  updateChallenge: (id, payload) =>
    request(`/admin/challenges/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  cancelRoom: (code) =>
    isDemoMode()
      ? demoApi.rooms.cancel(code)
      : request(`/admin/rooms/${encodeURIComponent(code)}/cancel`, { method: 'POST' }),
};
