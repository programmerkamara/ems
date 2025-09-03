import React from 'react';
import { DialogContent, DialogActions, Button, Typography, Box } from '@mui/material';
import {
  Info as InfoIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  CheckCircle as SuccessIcon,
} from '@mui/icons-material';

interface InfoDialogProps {
  message: string | React.ReactNode;
  buttonText?: string;
  onClose: () => void;
  type?: 'info' | 'success' | 'warning' | 'error';
}

/**
 * Information dialog component for displaying messages
 */
const InfoDialog: React.FC<InfoDialogProps> = ({
  message,
  buttonText = 'OK',
  onClose,
  type = 'info',
}) => {
  // Get icon based on type
  const getIcon = () => {
    switch (type) {
      case 'success':
        return <SuccessIcon color="success" sx={{ fontSize: 40 }} />;
      case 'warning':
        return <WarningIcon color="warning" sx={{ fontSize: 40 }} />;
      case 'error':
        return <ErrorIcon color="error" sx={{ fontSize: 40 }} />;
      default:
        return <InfoIcon color="info" sx={{ fontSize: 40 }} />;
    }
  };

  // Get color based on type
  const getColor = () => {
    switch (type) {
      case 'success':
        return 'success.main';
      case 'warning':
        return 'warning.main';
      case 'error':
        return 'error.main';
      default:
        return 'info.main';
    }
  };

  return (
    <>
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 2 }}>
          {getIcon()}
          <Box sx={{ mt: 2, textAlign: 'center' }}>
            {typeof message === 'string' ? (
              <Typography variant="body1">{message}</Typography>
            ) : (
              message
            )}
          </Box>
        </Box>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'center' }}>
        <Button 
          onClick={onClose} 
          variant="contained" 
          sx={{ bgcolor: getColor(), '&:hover': { bgcolor: getColor() } }}
        >
          {buttonText}
        </Button>
      </DialogActions>
    </>
  );
};

export default InfoDialog;