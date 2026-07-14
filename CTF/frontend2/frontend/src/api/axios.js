import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 60000, // 60 second timeout — won't hang forever
});

api.interceptors.request.use(config => {
  try {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch { /* ignore */ }
  return config;
});

// Handle 401 — token expired, log user out
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('player');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;