import axios from 'axios';

// Create an Axios instance
const api = axios.create({
  baseURL: '/arsip-api',
  headers: {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  },
});

// Add a request interceptor to attach the token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('srikandi_token');
    if (token) {
      // Clean token just in case it has quotes or whitespace
      const cleanToken = token.replace(/['"]+/g, '').trim();
      config.headers['Authorization'] = `Bearer ${cleanToken}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
