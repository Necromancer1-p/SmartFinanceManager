import 'bootstrap/dist/css/bootstrap.min.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import axios from 'axios';
import './index.css';
import App from './App.jsx';
import config from './config';
import { ToastProvider } from './components/ToastProvider';

// ✅ 1. Import Query tools
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// ✅ 2. Create the Client
const queryClient = new QueryClient();

axios.defaults.withCredentials = true;

axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      error.response &&
      error.response.status === 401 &&
      !originalRequest._retry &&
      originalRequest.url &&
      !originalRequest.url.includes('/refresh') &&
      !originalRequest.url.includes('/login')
    ) {
      originalRequest._retry = true;
      try {
        await axios.post(`${config.API_URL}/refresh`);
        return axios(originalRequest);
      } catch (refreshError) {
        console.error("Session expired. Please login again.");
        localStorage.removeItem('username');
        window.location.href = '/login'; 
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* ✅ 3. Wrap your App inside the Provider */}
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <App />
      </ToastProvider>
    </QueryClientProvider>
  </StrictMode>,
);