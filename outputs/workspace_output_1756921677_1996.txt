import { useState, useEffect, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { showSnackbar } from '../redux/slices/uiSlice';
import { fetchWithCache } from '../utils/apiClient';

interface UseFetchOptions {
  url: string;
  initialData?: any;
  dependencies?: any[];
  autoFetch?: boolean;
  cacheKey?: string;
  cacheTTL?: number; // Time to live in milliseconds
  errorMessage?: string;
}

/**
 * Custom hook for fetching data with offline support
 */
export function useFetch<T = any>({
  url,
  initialData = null,
  dependencies = [],
  autoFetch = true,
  cacheKey,
  cacheTTL = 24 * 60 * 60 * 1000, // 24 hours
  errorMessage = 'Failed to fetch data',
}: UseFetchOptions) {
  const [data, setData] = useState<T | null>(initialData);
  const [loading, setLoading] = useState<boolean>(autoFetch);
  const [error, setError] = useState<Error | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(!navigator.onLine);
  const [lastFetched, setLastFetched] = useState<Date | null>(null);
  
  const dispatch = useDispatch();
  
  // Generate a cache key if not provided
  const effectiveCacheKey = cacheKey || `fetch_cache:${url}`;
  
  // Function to fetch data
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Try to get from cache first if offline
      if (!navigator.onLine) {
        const cachedData = loadFromCache();
        
        if (cachedData) {
          setData(cachedData);
          setLastFetched(new Date(cachedData.timestamp));
          setLoading(false);
          return cachedData;
        } else {
          throw new Error('You are offline and no cached data is available');
        }
      }
      
      // Fetch data with cache support
      const result = await fetchWithCache<T>(url);
      
      // Save to cache
      saveToCache(result);
      
      // Update state
      setData(result);
      setLastFetched(new Date());
      
      return result;
    } catch (err) {
      console.error('Error fetching data:', err);
      
      // Try to get from cache as fallback
      const cachedData = loadFromCache();
      
      if (cachedData) {
        setData(cachedData);
        setLastFetched(new Date(cachedData.timestamp));
        
        // Show warning that we're using cached data
        dispatch(showSnackbar({
          message: 'Showing cached data. Could not fetch latest information.',
          severity: 'warning',
        }));
      } else {
        setError(err instanceof Error ? err : new Error(errorMessage));
        
        // Show error message
        dispatch(showSnackbar({
          message: errorMessage,
          severity: 'error',
        }));
      }
      
      throw err;
    } finally {
      setLoading(false);
    }
  }, [url, effectiveCacheKey, cacheTTL, errorMessage, dispatch]);
  
  // Load data from cache
  const loadFromCache = useCallback(() => {
    try {
      const cachedItem = localStorage.getItem(effectiveCacheKey);
      
      if (!cachedItem) {
        return null;
      }
      
      const { data, timestamp } = JSON.parse(cachedItem);
      
      // Check if cache is expired
      if (Date.now() - timestamp > cacheTTL) {
        localStorage.removeItem(effectiveCacheKey);
        return null;
      }
      
      return { ...data, timestamp };
    } catch (err) {
      console.error('Failed to load from cache:', err);
      return null;
    }
  }, [effectiveCacheKey, cacheTTL]);
  
  // Save data to cache
  const saveToCache = useCallback((data: T) => {
    try {
      localStorage.setItem(
        effectiveCacheKey,
        JSON.stringify({
          data,
          timestamp: Date.now(),
        })
      );
    } catch (err) {
      console.error('Failed to save to cache:', err);
    }
  }, [effectiveCacheKey]);
  
  // Fetch data on mount and when dependencies change
  useEffect(() => {
    if (autoFetch) {
      fetchData().catch(console.error);
    }
  }, [fetchData, autoFetch, ...dependencies]);
  
  // Set up online/offline listeners
  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      // Refetch data when coming back online
      fetchData().catch(console.error);
    };
    
    const handleOffline = () => {
      setIsOffline(true);
    };
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [fetchData]);
  
  return {
    data,
    loading,
    error,
    isOffline,
    refetch: fetchData,
    lastFetched,
  };
}