import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Snackbar, Alert } from '@mui/material';
import { hideSnackbar } from '../../redux/slices/uiSlice';
import { RootState } from '../../redux/store';

/**
 * Global snackbar component for displaying notifications
 */
const GlobalSnackbar: React.FC = () => {
  const dispatch = useDispatch();
  const { snackbarOpen, snackbarMessage, snackbarSeverity } = useSelector(
    (state: RootState) => state.ui
  );

  const handleClose = (event?: React.SyntheticEvent | Event, reason?: string) => {
    if (reason === 'clickaway') {
      return;
    }
    dispatch(hideSnackbar());
  };

  return (
    <Snackbar
      open={snackbarOpen}
      autoHideDuration={6000}
      onClose={handleClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <Alert
        onClose={handleClose}
        severity={snackbarSeverity as 'success' | 'info' | 'warning' | 'error'}
        sx={{ width: '100%' }}
        elevation={6}
        variant="filled"
      >
        {snackbarMessage}
      </Alert>
    </Snackbar>
  );
};

export default GlobalSnackbar;