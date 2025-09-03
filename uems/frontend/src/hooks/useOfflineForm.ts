import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { showSnackbar } from '../redux/slices/uiSlice';
import offlineManager from '../utils/offlineManager';
import apiClient from '../utils/apiClient';

interface UseOfflineFormOptions {
  endpoint: string;
  method?: 'post' | 'put' | 'patch' | 'delete';
  onSuccess?: (data: any) => void;
  onError?: (error: any) => void;
  successMessage?: string;
  errorMessage?: string;
}

/**
 * Custom hook for handling form submissions with offline support
 */
export function useOfflineForm<T = any, E = any>({
  endpoint,
  method = 'post',
  onSuccess,
  onError,
  successMessage = 'Operation completed successfully',
  errorMessage = 'Operation failed',
}: UseOfflineFormOptions) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<E | null>(null);
  const [data, setData] = useState<T | null>(null);
  const dispatch = useDispatch();

  const submit = async (formData: any) => {
    setLoading(true);
    setError(null);

    try {
      // Check if online
      if (!navigator.onLine) {
        // Store for offline processing
        offlineManager.addPendingRequest(
          endpoint,
          method,
          formData,
          { 'Content-Type': 'application/json' }
        );

        // Show success message
        dispatch(showSnackbar({
          message: 'Form saved offline. It will be submitted when you reconnect.',
          severity: 'info',
        }));

        // Call success callback if provided
        if (onSuccess) {
          onSuccess({
            success: true,
            offlineQueued: true,
            message: 'Form queued for offline submission',
          });
        }

        setLoading(false);
        return {
          success: true,
          offlineQueued: true,
          message: 'Form queued for offline submission',
        };
      }

      // Online submission
      let response;
      switch (method) {
        case 'post':
          response = await apiClient.post(endpoint, formData);
          break;
        case 'put':
          response = await apiClient.put(endpoint, formData);
          break;
        case 'patch':
          response = await apiClient.patch(endpoint, formData);
          break;
        case 'delete':
          response = await apiClient.delete(endpoint, { data: formData });
          break;
      }

      // Set data and show success message
      setData(response.data);
      dispatch(showSnackbar({
        message: successMessage,
        severity: 'success',
      }));

      // Call success callback if provided
      if (onSuccess) {
        onSuccess(response.data);
      }

      return response.data;
    } catch (err: any) {
      // Handle error
      setError(err.response?.data || err);
      
      // Show error message
      dispatch(showSnackbar({
        message: err.response?.data?.detail || errorMessage,
        severity: 'error',
      }));

      // Call error callback if provided
      if (onError) {
        onError(err.response?.data || err);
      }

      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    submit,
    loading,
    error,
    data,
  };
}