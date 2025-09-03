import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  TextField,
  Button,
  Box,
  Typography,
  Alert,
  CircularProgress,
} from '@mui/material';
import { verify2FA, clearAuthError } from '../../redux/slices/authSlice';
import { RootState, AppDispatch } from '../../redux/store';

const TwoFactorAuthPage: React.FC = () => {
  const [token, setToken] = useState('');
  const [tokenError, setTokenError] = useState('');

  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  
  const { loading, error, isAuthenticated, twoFactorEmail } = useSelector(
    (state: RootState) => state.auth
  );

  useEffect(() => {
    // Clear any previous auth errors
    dispatch(clearAuthError());
    
    // If no 2FA email is set, redirect to login
    if (!twoFactorEmail) {
      navigate('/login');
    }
    
    // If already authenticated, redirect to dashboard
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [dispatch, navigate, twoFactorEmail, isAuthenticated]);

  const validateToken = (token: string): boolean => {
    if (!token) {
      setTokenError('Verification code is required');
      return false;
    } else if (token.length !== 6 && token.length !== 8) {
      setTokenError('Please enter a valid verification code');
      return false;
    }
    setTokenError('');
    return true;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const isTokenValid = validateToken(token);
    
    if (isTokenValid && twoFactorEmail) {
      dispatch(verify2FA({ email: twoFactorEmail, token }));
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate sx={{ mt: 1 }}>
      <Typography component="h1" variant="h5" align="center" gutterBottom>
        Two-Factor Authentication
      </Typography>
      
      <Typography variant="body1" align="center" sx={{ mb: 2 }}>
        Please enter the verification code from your authenticator app or backup code.
      </Typography>
      
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error.detail || 'Verification failed. Please try again.'}
        </Alert>
      )}
      
      <TextField
        margin="normal"
        required
        fullWidth
        id="token"
        label="Verification Code"
        name="token"
        autoComplete="one-time-code"
        autoFocus
        value={token}
        onChange={(e) => setToken(e.target.value)}
        error={!!tokenError}
        helperText={tokenError}
        disabled={loading}
        inputProps={{ maxLength: 8 }}
      />
      
      <Button
        type="submit"
        fullWidth
        variant="contained"
        sx={{ mt: 3, mb: 2 }}
        disabled={loading}
      >
        {loading ? <CircularProgress size={24} /> : 'Verify'}
      </Button>
      
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
        <Button
          variant="text"
          onClick={() => navigate('/login')}
          disabled={loading}
        >
          Back to Login
        </Button>
      </Box>
    </Box>
  );
};

export default TwoFactorAuthPage;