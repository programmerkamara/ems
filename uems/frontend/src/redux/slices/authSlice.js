import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import jwt_decode from 'jwt-decode';

// API base URL
const API_URL = '/api';

// Helper function to set auth tokens in axios headers
const setAuthToken = (token) => {
  if (token) {
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete axios.defaults.headers.common['Authorization'];
  }
};

// Check if token is expired
const isTokenExpired = (token) => {
  try {
    const decoded = jwt_decode(token);
    return decoded.exp < Date.now() / 1000;
  } catch (error) {
    return true;
  }
};

// Async thunks
export const login = createAsyncThunk(
  'auth/login',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/auth/login/`, { email, password });
      
      // Check if 2FA is required
      if (response.data.requires_2fa) {
        return {
          requires2FA: true,
          email: response.data.email,
        };
      }
      
      // Set token in axios headers
      setAuthToken(response.data.access);
      
      // Store tokens in localStorage
      localStorage.setItem('accessToken', response.data.access);
      localStorage.setItem('refreshToken', response.data.refresh);
      
      return {
        user: response.data.user,
        token: response.data.access,
        refreshToken: response.data.refresh,
      };
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Login failed' });
    }
  }
);

export const verify2FA = createAsyncThunk(
  'auth/verify2FA',
  async ({ email, token }, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/auth/verify-2fa/`, { email, token });
      
      // Set token in axios headers
      setAuthToken(response.data.access);
      
      // Store tokens in localStorage
      localStorage.setItem('accessToken', response.data.access);
      localStorage.setItem('refreshToken', response.data.refresh);
      
      return {
        user: response.data.user,
        token: response.data.access,
        refreshToken: response.data.refresh,
      };
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: '2FA verification failed' });
    }
  }
);

export const logout = createAsyncThunk(
  'auth/logout',
  async (_, { getState, rejectWithValue }) => {
    try {
      const { refreshToken } = getState().auth;
      
      // Call logout API
      await axios.post(`${API_URL}/auth/logout/`, { refresh: refreshToken });
      
      // Remove tokens from localStorage
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      
      // Remove token from axios headers
      setAuthToken(null);
      
      return null;
    } catch (error) {
      // Even if the API call fails, we still want to log out locally
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      setAuthToken(null);
      
      return rejectWithValue(error.response?.data || { detail: 'Logout failed' });
    }
  }
);

export const refreshToken = createAsyncThunk(
  'auth/refreshToken',
  async (_, { getState, rejectWithValue }) => {
    try {
      const { refreshToken } = getState().auth;
      
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }
      
      const response = await axios.post(`${API_URL}/token/refresh/`, { refresh: refreshToken });
      
      // Set new token in axios headers
      setAuthToken(response.data.access);
      
      // Update token in localStorage
      localStorage.setItem('accessToken', response.data.access);
      
      return {
        token: response.data.access,
      };
    } catch (error) {
      // If refresh fails, log out
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      setAuthToken(null);
      
      return rejectWithValue(error.response?.data || { detail: 'Token refresh failed' });
    }
  }
);

export const requestPasswordReset = createAsyncThunk(
  'auth/requestPasswordReset',
  async (email, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/auth/request-reset/`, { email });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Password reset request failed' });
    }
  }
);

export const confirmPasswordReset = createAsyncThunk(
  'auth/confirmPasswordReset',
  async ({ token, password, password_confirm }, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/auth/confirm-reset/`, {
        token,
        password,
        password_confirm,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Password reset confirmation failed' });
    }
  }
);

// Initial state
const initialState = {
  user: null,
  token: localStorage.getItem('accessToken') || null,
  refreshToken: localStorage.getItem('refreshToken') || null,
  isAuthenticated: !!localStorage.getItem('accessToken'),
  loading: false,
  error: null,
  requires2FA: false,
  twoFactorEmail: null,
  resetRequested: false,
  resetConfirmed: false,
};

// Set token in axios headers on initialization if available
if (initialState.token) {
  // Check if token is expired
  if (isTokenExpired(initialState.token)) {
    // Token is expired, remove it
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    initialState.token = null;
    initialState.refreshToken = null;
    initialState.isAuthenticated = false;
  } else {
    // Token is valid, set it in axios headers
    setAuthToken(initialState.token);
  }
}

// Auth slice
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError: (state) => {
      state.error = null;
    },
    clearResetStatus: (state) => {
      state.resetRequested = false;
      state.resetConfirmed = false;
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.requires2FA = false;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        
        if (action.payload.requires2FA) {
          state.requires2FA = true;
          state.twoFactorEmail = action.payload.email;
        } else {
          state.user = action.payload.user;
          state.token = action.payload.token;
          state.refreshToken = action.payload.refreshToken;
          state.isAuthenticated = true;
          state.requires2FA = false;
          state.twoFactorEmail = null;
        }
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Login failed' };
        state.isAuthenticated = false;
        state.user = null;
        state.token = null;
        state.refreshToken = null;
      })
      
      // 2FA Verification
      .addCase(verify2FA.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(verify2FA.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.refreshToken = action.payload.refreshToken;
        state.isAuthenticated = true;
        state.requires2FA = false;
        state.twoFactorEmail = null;
      })
      .addCase(verify2FA.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: '2FA verification failed' };
      })
      
      // Logout
      .addCase(logout.pending, (state) => {
        state.loading = true;
      })
      .addCase(logout.fulfilled, (state) => {
        state.loading = false;
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        state.isAuthenticated = false;
        state.error = null;
      })
      .addCase(logout.rejected, (state) => {
        state.loading = false;
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        state.isAuthenticated = false;
      })
      
      // Token Refresh
      .addCase(refreshToken.pending, (state) => {
        state.loading = true;
      })
      .addCase(refreshToken.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.token;
        state.isAuthenticated = true;
      })
      .addCase(refreshToken.rejected, (state) => {
        state.loading = false;
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        state.isAuthenticated = false;
      })
      
      // Password Reset Request
      .addCase(requestPasswordReset.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.resetRequested = false;
      })
      .addCase(requestPasswordReset.fulfilled, (state) => {
        state.loading = false;
        state.resetRequested = true;
      })
      .addCase(requestPasswordReset.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Password reset request failed' };
        state.resetRequested = false;
      })
      
      // Password Reset Confirmation
      .addCase(confirmPasswordReset.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.resetConfirmed = false;
      })
      .addCase(confirmPasswordReset.fulfilled, (state) => {
        state.loading = false;
        state.resetConfirmed = true;
      })
      .addCase(confirmPasswordReset.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Password reset confirmation failed' };
        state.resetConfirmed = false;
      });
  },
});

export const { clearAuthError, clearResetStatus } = authSlice.actions;

export default authSlice.reducer;