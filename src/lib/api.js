import axios from 'axios';
import Swal from 'sweetalert2';

// Create an Axios instance
const api = axios.create({
  baseURL: import.meta.env.DEV ? '/arsip-api' : 'https://api.arsip.go.id',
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

// Add a response interceptor to handle errors globally
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 502) {
      Swal.fire({
        icon: 'error',
        title: 'Server Error',
        text: 'Srikandi lagi error (502 Bad Gateway)',
        confirmButtonColor: '#0066cc'
      });
    }
    return Promise.reject(error);
  }
);

export default api;
