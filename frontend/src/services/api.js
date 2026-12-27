import axios from 'axios';

const rawBaseURL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000/api' : '');

if (!rawBaseURL) {
  console.error(
    'VITE_API_URL is not set. Add it in Vercel Environment Variables as https://ticketnova-backend.onrender.com/api'
  );
}

const cleaned = rawBaseURL.replace(/\/+$/, '');
const normalizedBaseURL = cleaned.endsWith('/api')
  ? cleaned
  : `${cleaned}/api`;

const api = axios.create({
  baseURL: normalizedBaseURL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('tn_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;