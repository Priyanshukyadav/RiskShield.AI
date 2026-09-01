import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Auto attach token if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('riskshield_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Helper for demo auto login if no token is saved
export const ensureDemoAuth = async () => {
  let token = localStorage.getItem('riskshield_token');
  if (!token) {
    try {
      const res = await axios.post(`${API_BASE_URL}/api/auth/register`, {
        email: `analyst_${Date.now()}@riskshield.ai`,
        password: 'Password123!',
        role: 'analyst'
      });
      if (res.data && res.data.token) {
        token = res.data.token;
        localStorage.setItem('riskshield_token', token);
      }
    } catch (err) {
      // Fallback try login
      try {
        const loginRes = await axios.post(`${API_BASE_URL}/api/auth/login`, {
          email: 'analyst@riskshield.ai',
          password: 'Password123!'
        });
        if (loginRes.data && loginRes.data.token) {
          token = loginRes.data.token;
          localStorage.setItem('riskshield_token', token);
        }
      } catch (loginErr) {
        console.warn('Demo auth registration failed, proceeding anonymously or using mock token');
      }
    }
  }
  return token;
};

export const fetchDashboardSummary = async () => {
  await ensureDemoAuth();
  const res = await api.get('/api/dashboard/summary');
  return res.data;
};

export const fetchDashboardMetrics = async () => {
  await ensureDemoAuth();
  const res = await api.get('/api/dashboard/metrics');
  return res.data;
};

export const fetchIncidents = async (params = {}) => {
  await ensureDemoAuth();
  const res = await api.get('/api/incidents', { params });
  return res.data;
};

export const fetchIncidentById = async (id) => {
  await ensureDemoAuth();
  const res = await api.get(`/api/incidents/${id}`);
  return res.data;
};

export const submitIncidentReview = async (id, decision, reason) => {
  await ensureDemoAuth();
  const res = await api.post(`/api/incidents/${id}/review`, { decision, reason });
  return res.data;
};

export const triggerScenario = async (scenarioId) => {
  await ensureDemoAuth();
  const res = await api.post('/api/simulator/scenarios', { scenario: scenarioId });
  return res.data;
};

export const fetchAuditLogs = async (params = {}) => {
  await ensureDemoAuth();
  const res = await api.get('/api/audit', { params });
  return res.data;
};

export default api;
