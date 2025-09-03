import React from 'react';
import { DialogContent, DialogActions, Button, CircularProgress } from '@mui/material';

interface FormDialogProps {
  formComponent: React.ReactNode;
  submitText?: string;
  cancelText?: string;
  onSubmit?: () => void;
  onClose: () => void;
  loading?: boolean;
  disableSubmit?: boolean;
}

/**
 * Form dialog component that wraps any form component
 */
const FormDialog: React.FC<FormDialogProps> = ({
  formComponent,
  submitText = 'Submit',
  cancelText = 'Cancel',
  onSubmit,
  onClose,
  loading = false,
  disableSubmit = false,
}) => {
  const handleSubmit = () => {
    if (onSubmit) {
      onSubmit();
    }
  };

  return (
    <>
      <DialogContent>
        {formComponent}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="inherit" disabled={loading}>
          {cancelText}
        </Button>
        <Button 
          onClick={handleSubmit} 
          color="primary" 
          variant="contained" 
          disabled={disableSubmit || loading}
        >
          {loading ? <CircularProgress size={24} /> : submitText}
        </Button>
      </DialogActions>
    </>
  );
};

export default FormDialog;