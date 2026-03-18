import 'bootstrap/dist/css/bootstrap.min.css';
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import axios from 'axios';
import './index.css'
import App from './App.jsx'
import config from './config';

// 1. Send cookies with every request
axios.defaults.withCredentials = true;

// 2. Setup Axios Interceptor
axios.interceptors.response.use(
  (response) => {
    return response; // All good, return normal response
  },
  async (error) => {
    const originalRequest = error.config;

    // If error is 401 (Token Expired) and we haven't already tried retrying it
    if (error.response && error.response.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true; // Prevent infinite loops

      try {
        // Silently call the refresh endpoint
        await axios.post(`${config.API_URL}/refresh`);
        
        // If success, the browser has saved the new access_token cookie.
        // Now retry the original request!
        return axios(originalRequest);
      } catch (refreshError) {
        // If refresh token is ALSO expired, force user to login page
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
    <App />
  </StrictMode>,
)
