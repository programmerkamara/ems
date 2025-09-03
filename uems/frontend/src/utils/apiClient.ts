import axios, { AxiosRequestConfig, AxiosResponse, AxiosError } from 'axios';
import offlineManager from './offlineManager';
import { store } from '../redux/store';
import { logout, refreshToken } from '../redux/slices/authSlice';
import { showSnackbar } from '../redux/slices/uiSlice';

// Create axios instance
const apiClient = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    // Get token from store
    const state = store.getState();
    const token = state.auth.token;
    
    // If token exists, add to headers
    if (token) {
      config.headers = config.headers || {};
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };
    
    // Handle offline mode
    if (!navigator.onLine || error.message === 'Network Error') {
      // Check if the request is a mutation (not GET)
      if (originalRequest.method !== 'get' && originalRequest.method !== 'GET') {
        // Store the request for later
        offlineManager.addPendingRequest(
          originalRequest.url || '',
          originalRequest.method || 'GET',
          originalRequest.data,
          originalRequest.headers
        );
        
        // Return a mock successful response
        return Promise.resolve({
          status: 200,
          data: { 
            success: true, 
            offlineQueued: true,
            message: 'Request queued for offline processing'
          },
          headers: {},
          config: originalRequest,
          statusText: 'OK (Offline)'
        });
      }
      
      // For GET requests, reject with offline error
      store.dispatch(showSnackbar({
        message: 'You are offline. Some features may be limited.',
        severity: 'warning'
      }));
      
      return Promise.reject(new Error('Offline Mode: Cannot fetch data'));
    }
    
    // Handle token expiration
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        // Try to refresh the token
        await store.dispatch(refreshToken());
        const state = store.getState();
        
        // If token refresh was successful
        if (state.auth.token) {
          // Update the authorization header
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers['Authorization'] = `Bearer ${state.auth.token}`;
          
          // Retry the original request
          return apiClient(originalRequest);
        }
      } catch (refreshError) {
        // If token refresh failed, logout
        store.dispatch(logout());
        store.dispatch(showSnackbar({
          message: 'Your session has expired. Please log in again.',
          severity: 'error'
        }));
      }
    }
    
    // Handle other errors
    const errorMessage = error.response?.data?.detail || error.message || 'An error occurred';
    store.dispatch(showSnackbar({
      message: errorMessage,
      severity: 'error'
    }));
    
    return Promise.reject(error);
  }
);

// Wrapper for GET requests with offline caching
export const fetchWithCache = async <T>(url: string, config?: AxiosRequestConfig): Promise<T> => {
  const cacheKey = `api-cache:${url}`;
  
  try {
    // Try to get from network first
    const response = await apiClient.get<T>(url, config);
    
    // Cache the successful response
    try {
      localStorage.setItem(cacheKey, JSON.stringify({
        data: response.data,
        timestamp: Date.now()
      }));
    } catch (e) {
      console.warn('Failed to cache response:', e);
    }
    
    return response.data;
  } catch (error) {
    // If offline, try to get from cache
    if (!navigator.onLine) {
      try {
        const cachedData = localStorage.getItem(cacheKey);
        
        if (cachedData) {
          const parsed = JSON.parse(cachedData);
          
          // Check if cache is not too old (24 hours)
          const cacheAge = Date.now() - parsed.timestamp;
          if (cacheAge < 24 * 60 * 60 * 1000) {
            store.dispatch(showSnackbar({
              message: 'Showing cached data (offline mode)',
              severity: 'info'
            }));
            
            return parsed.data;
          }
        }
      } catch (e) {
        console.warn('Failed to retrieve cached data:', e);
      }
    }
    
    // Re-throw the error if we couldn't get cached data
    throw error;
  }
};

export default apiClient;