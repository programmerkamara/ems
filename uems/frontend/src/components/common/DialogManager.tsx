import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  Button,
  IconButton,
  Typography,
  Box
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { closeDialog } from '../../redux/slices/uiSlice';
import { RootState } from '../../redux/store';

// Import dialog components
import ConfirmDialog from './dialogs/ConfirmDialog';
import FormDialog from './dialogs/FormDialog';
import InfoDialog from './dialogs/InfoDialog';

/**
 * Dialog manager component for handling different types of dialogs
 */
const DialogManager: React.FC = () => {
  const dispatch = useDispatch();
  const { dialogOpen, dialogType, dialogProps } = useSelector(
    (state: RootState) => state.ui
  );

  const handleClose = () => {
    dispatch(closeDialog());
  };

  // Render the appropriate dialog based on type
  const renderDialogContent = () => {
    switch (dialogType) {
      case 'confirm':
        return <ConfirmDialog {...dialogProps} onClose={handleClose} />;
      case 'form':
        return <FormDialog {...dialogProps} onClose={handleClose} />;
      case 'info':
        return <InfoDialog {...dialogProps} onClose={handleClose} />;
      default:
        return (
          <Box>
            <Typography>Unknown dialog type</Typography>
            <DialogActions>
              <Button onClick={handleClose}>Close</Button>
            </DialogActions>
          </Box>
        );
    }
  };

  return (
    <Dialog
      open={dialogOpen}
      onClose={handleClose}
      aria-labelledby="dialog-title"
      maxWidth={dialogProps?.maxWidth || 'sm'}
      fullWidth={dialogProps?.fullWidth !== false}
    >
      {dialogProps?.title && (
        <DialogTitle id="dialog-title" sx={{ m: 0, p: 2 }}>
          {dialogProps.title}
          <IconButton
            aria-label="close"
            onClick={handleClose}
            sx={{
              position: 'absolute',
              right: 8,
              top: 8,
              color: (theme) => theme.palette.grey[500],
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
      )}
      <DialogContent dividers={dialogProps?.dividers !== false}>
        {renderDialogContent()}
      </DialogContent>
    </Dialog>
  );
};

export default DialogManager;