const TOKEN_KEY = 'kitbridge_token';
const USER_KEY = 'kitbridge_user';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000/api';

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const storeAuth = (token, user) => {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new CustomEvent('kitbridge-auth-changed'));
};

export const clearAuth = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new CustomEvent('kitbridge-auth-changed'));
};

// fetch wrapper: attaches the JWT, parses JSON, normalizes errors into
// Error objects carrying .status, and clears the session on 401.
export const apiRequest = async (path, options = {}) => {
  const token = getToken();
  const headers = { ...(options.headers || {}) };

  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body !== undefined && typeof options.body !== 'string') {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    const error = new Error('Cannot reach the server. Is the backend running?');
    error.status = 0;
    throw error;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401) clearAuth();
    const error = new Error(
      (data && data.message) || `Request failed (${response.status})`
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
};

export const api = {
  get: (path) => apiRequest(path, { method: 'GET' }),
  post: (path, body) => apiRequest(path, { method: 'POST', body: body ?? {} }),
  put: (path, body) => apiRequest(path, { method: 'PUT', body: body ?? {} }),
  del: (path) => apiRequest(path, { method: 'DELETE' }),
};
