// Use current origin so we can serve frontend via a proxy that forwards API calls
export const API_BASE = window.location.origin;

export const ENDPOINTS = {
  ping: `${API_BASE}/ping`,
  flags: `${API_BASE}/flags`,
  submitFlag: (id) => `${API_BASE}/flags/${id}/submit`,
  fallbackEcho: `${API_BASE}/echo`,
};

export const DEFAULT_CENTER = [-2.5, 118.0];
export const DEFAULT_ZOOM = 5;
