import { useState, useEffect } from 'react';
import { SyncEntityType, SyncableEntity } from '../utils/syncService';
import syncService from '../utils/syncService';
import offlineManager from '../utils/offlineManager';

/**
 * Custom hook for managing offline data
 * @param type The type of entity to manage
 * @param fetchOnline Function to fetch data from the server
 * @param options Additional options
 */
export function useOfflineData<T>(
  type: SyncEntityType,
  fetchOnline: () => Promise<T[]>,
  options: {
    key?: string;
    ttl?: number; // Time to live in milliseconds
    mergeStrategy?: 'server-wins' | 'client-wins' | 'newest-wins';
  } = {}
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(!navigator.onLine);

  const {
    key = `offline_data_${type}`,
    ttl = 24 * 60 * 60 * 1000, // 24 hours
    mergeStrategy = 'newest-wins',
  } = options;

  // Load data from cache or server
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);

      try {
        // Try to load from cache first
        const cachedData = loadFromCache();
        
        if (cachedData) {
          setData(cachedData);
        }

        // If online, fetch from server
        if (navigator.onLine) {
          try {
            const onlineData = await fetchOnline();
            
            // Merge with cached data based on strategy
            const mergedData = mergeData(cachedData || [], onlineData);
            
            // Update state and cache
            setData(mergedData);
            saveToCache(mergedData);
          } catch (err) {
            console.error('Failed to fetch online data:', err);
            // If we have cached data, we can continue with that
            if (!cachedData) {
              setError(err instanceof Error ? err : new Error('Failed to fetch data'));
            }
          }
        } else {
          // If offline and no cached data
          if (!cachedData) {
            setError(new Error('You are offline and no cached data is available'));
          }
        }
      } finally {
        setLoading(false);
      }
    };

    loadData();

    // Set up online/offline listeners
    const handleOnline = () => {
      setIsOffline(false);
      loadData();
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
  }, [key, type]);

  // Load data from cache
  const loadFromCache = (): T[] | null => {
    try {
      const cachedItem = localStorage.getItem(key);
      
      if (!cachedItem) {
        return null;
      }
      
      const { data, timestamp } = JSON.parse(cachedItem);
      
      // Check if cache is expired
      if (Date.now() - timestamp > ttl) {
        localStorage.removeItem(key);
        return null;
      }
      
      return data;
    } catch (err) {
      console.error('Failed to load from cache:', err);
      return null;
    }
  };

  // Save data to cache
  const saveToCache = (data: T[]): void => {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          data,
          timestamp: Date.now(),
        })
      );
    } catch (err) {
      console.error('Failed to save to cache:', err);
    }
  };

  // Merge online and offline data
  const mergeData = (offlineData: T[], onlineData: T[]): T[] => {
    if (mergeStrategy === 'server-wins') {
      return onlineData;
    }

    if (mergeStrategy === 'client-wins') {
      // Get IDs from online data
      const onlineIds = new Set(onlineData.map((item: any) => item.id));
      
      // Keep offline items that don't exist online
      const uniqueOfflineItems = offlineData.filter((item: any) => !onlineIds.has(item.id));
      
      return [...uniqueOfflineItems, ...onlineData];
    }

    if (mergeStrategy === 'newest-wins') {
      // Create a map of all items by ID
      const itemMap = new Map();
      
      // Add online items
      onlineData.forEach((item: any) => {
        itemMap.set(item.id, {
          ...item,
          lastModified: item.lastModified || Date.now(),
        });
      });
      
      // Add offline items if newer
      offlineData.forEach((item: any) => {
        const existingItem = itemMap.get(item.id);
        
        if (!existingItem || (item.lastModified && item.lastModified > existingItem.lastModified)) {
          itemMap.set(item.id, item);
        }
      });
      
      return Array.from(itemMap.values());
    }

    return onlineData;
  };

  // Save an item for offline use
  const saveOfflineItem = (item: T): void => {
    // Save to sync service
    syncService.saveOfflineEntity({
      id: (item as any).id,
      type,
      data: item,
      lastModified: Date.now(),
      synced: false,
    });
    
    // Update local state
    setData((prevData) => {
      const existingIndex = prevData.findIndex((i: any) => i.id === (item as any).id);
      
      if (existingIndex >= 0) {
        const newData = [...prevData];
        newData[existingIndex] = item;
        saveToCache(newData);
        return newData;
      } else {
        const newData = [...prevData, item];
        saveToCache(newData);
        return newData;
      }
    });
  };

  return {
    data,
    loading,
    error,
    isOffline,
    saveOfflineItem,
    pendingRequests: offlineManager.getPendingRequestCount(),
  };
}