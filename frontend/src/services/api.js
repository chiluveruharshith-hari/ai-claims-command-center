const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = {
  async get(path) {
    const res = await fetch(`${API_BASE}${path}`);
    if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
    return res.json();
  },
  async post(path, body) {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
    return res.json();
  },

  dashboard: () => api.get('/dashboard'),
  claims: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return api.get(`/claims${qs ? '?' + qs : ''}`);
  },
  claim: (id) => api.get(`/claims/${id}`),
  analyze: (id) => api.post(`/claims/${id}/analyze`, {}),
  risk: (id) => api.get(`/claims/${id}/risk`),
  triage: (id) => api.get(`/claims/${id}/triage`),
  missingDocs: (id) => api.get(`/claims/${id}/missing-documents`),
  settlement: (id) => api.get(`/claims/${id}/settlement`),
  action: (id, action, notes = '') => api.post(`/claims/${id}/action`, { action, notes }),
  modelMetrics: () => api.get('/model/metrics'),
};

export default api;
