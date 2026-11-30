// Axios instance with JWT Authorization header attachment
// Dynamically adapts host for mobile/LAN access when REACT_APP_API_BASE_URL uses localhost
import axios from 'axios';

function resolveApiBaseUrl(): string {
  const configured = process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000/api';
  if (typeof window !== 'undefined' && window.location?.hostname) {
    const host = window.location.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1' && configured.includes('localhost')) {
      return configured.replace('localhost', host);
    }
  }
  return configured;
}

const API_BASE_URL = resolveApiBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  config.headers = config.headers || {};
  const jwt = localStorage.getItem('token');
  if (jwt) {
    config.headers['Authorization'] = `Bearer ${jwt}`;
  }
  return config;
});

export default api;
