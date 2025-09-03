import React, { useState, useEffect } from 'react';
import { Box, Typography, Paper, Snackbar, Alert } from '@mui/material';
import WifiOffIcon from '@mui/icons-material/WifiOff';
import offlineManager from '../../utils/offlineManager';

/**
 * Component to display offline status and pending requests
 */
const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [pendingRequests, setPendingRequests] = useState<number>(0);
  const [showSnackbar, setShowSnackbar] = useState<boolean>(false);
  const [lastOnlineChange, setLastOnlineChange] = useState<Date | null>(null);

  useEffect(() => {
    // Update online status
    const handleOnline = () => {
      setIsOnline(true);
      setLastOnlineChange(new Date());
      setShowSnackbar(true);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setLastOnlineChange(new Date());
      setShowSnackbar(true);
    };

    // Add event listeners
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Check pending requests periodically
    const interval = setInterval(() => {
      setPendingRequests(offlineManager.getPendingRequestCount());
    }, 5000);

    // Initial check
    setPendingRequests(offlineManager.getPendingRequestCount());

    // Cleanup
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, []);

  // Don't show anything if online and no pending requests
  if (isOnline && pendingRequests === 0) {
    return null;
  }

  return (
    <>
      {!isOnline && (
        <Paper
          elevation={3}
          sx={{
            position: 'fixed',
            bottom: 16,
            left: 16,
            zIndex: 1300,
            padding: 2,
            backgroundColor: 'error.light',
            color: 'error.contrastText',
            display: 'flex',
            alignItems: 'center',
            borderRadius: 2,
          }}
        >
          <WifiOffIcon sx={{ mr: 1 }} />
          <Box>
            <Typography variant="body1" fontWeight="bold">
              You are offline
            </Typography>
            <Typography variant="body2">
              Changes will be saved locally and synced when you reconnect.
            </Typography>
            {pendingRequests > 0 && (
              <Typography variant="body2" sx={{ mt: 1 }}>
                {pendingRequests} {pendingRequests === 1 ? 'request' : 'requests'} pending
              </Typography>
            )}
          </Box>
        </Paper>
      )}

      {isOnline && pendingRequests > 0 && (
        <Paper
          elevation={3}
          sx={{
            position: 'fixed',
            bottom: 16,
            left: 16,
            zIndex: 1300,
            padding: 2,
            backgroundColor: 'warning.light',
            color: 'warning.contrastText',
            display: 'flex',
            alignItems: 'center',
            borderRadius: 2,
          }}
        >
          <Box>
            <Typography variant="body1" fontWeight="bold">
              Syncing data...
            </Typography>
            <Typography variant="body2">
              {pendingRequests} {pendingRequests === 1 ? 'request' : 'requests'} pending
            </Typography>
          </Box>
        </Paper>
      )}

      <Snackbar
        open={showSnackbar}
        autoHideDuration={6000}
        onClose={() => setShowSnackbar(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setShowSnackbar(false)}
          severity={isOnline ? 'success' : 'error'}
          sx={{ width: '100%' }}
        >
          {isOnline
            ? 'You are back online! Your changes will be synced.'
            : 'You are offline. Changes will be saved locally.'}
        </Alert>
      </Snackbar>
    </>
  );
};

export default OfflineIndicator;