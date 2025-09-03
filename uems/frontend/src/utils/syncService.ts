import { store } from '../redux/store';
import { showSnackbar } from '../redux/slices/uiSlice';
import offlineManager from './offlineManager';
import apiClient from './apiClient';
import { compressToUTF16, decompressFromUTF16 } from 'lz-string';

/**
 * Types of data that can be synchronized
 */
export enum SyncEntityType {
  GRADE = 'grade',
  ATTENDANCE = 'attendance',
  EXAM_TIMETABLE = 'exam_timetable',
  USER_PROFILE = 'user_profile',
  COURSE = 'course',
  STUDENT = 'student',
  RESULT = 'result',
}

/**
 * Conflict resolution strategies
 */
export enum ConflictResolutionStrategy {
  CLIENT_WINS = 'client_wins',
  SERVER_WINS = 'server_wins',
  NEWEST_WINS = 'newest_wins',
  MANUAL = 'manual',
}

/**
 * Interface for data that can be synchronized
 */
export interface SyncableEntity {
  id: string | number;
  type: SyncEntityType;
  data: any;
  lastModified: number;
  synced: boolean;
  version?: number;
  conflictResolution?: ConflictResolutionStrategy;
  syncAttempts?: number;
  lastSyncAttempt?: number;
}

/**
 * Interface for sync statistics
 */
export interface SyncStats {
  totalEntities: number;
  syncedEntities: number;
  pendingEntities: number;
  failedEntities: number;
  lastSyncAttempt: number | null;
  lastSuccessfulSync: number | null;
  storageUsage: {
    used: number;
    total: number;
    percentage: number;
  };
}

/**
 * Service for synchronizing offline data
 */
export class SyncService {
  private static instance: SyncService;
  private syncInProgress: boolean = false;
  private localStorageKey: string = 'uems_offline_data';
  private compressionEnabled: boolean = true;
  private maxSyncAttempts: number = 5;
  private syncStats: SyncStats = {
    totalEntities: 0,
    syncedEntities: 0,
    pendingEntities: 0,
    failedEntities: 0,
    lastSyncAttempt: null,
    lastSuccessfulSync: null,
    storageUsage: {
      used: 0,
      total: 0,
      percentage: 0
    }
  };
  private syncListeners: Array<(stats: SyncStats) => void> = [];

  private constructor() {
    // Initialize sync service
    this.loadOfflineData();
    this.updateSyncStats();
    
    // Add event listeners for online/offline events
    window.addEventListener('online', this.handleOnline);
    
    // Listen for service worker messages
    navigator.serviceWorker?.addEventListener('message', this.handleServiceWorkerMessage);
    
    // Attempt to sync periodically
    setInterval(this.syncOfflineData, 60000); // Every minute
    
    // Update storage stats periodically
    setInterval(this.updateStorageStats, 300000); // Every 5 minutes
    
    // Initial storage stats check
    this.updateStorageStats();
  }

  /**
   * Get the singleton instance
   */
  public static getInstance(): SyncService {
    if (!SyncService.instance) {
      SyncService.instance = new SyncService();
    }
    return SyncService.instance;
  }

  /**
   * Handle online event
   */
  private handleOnline = () => {
    this.syncOfflineData();
  };

  /**
   * Handle service worker messages
   */
  private handleServiceWorkerMessage = (event: MessageEvent) => {
    if (event.data && event.data.type === 'BACKGROUND_SYNC_SUCCESS') {
      store.dispatch(showSnackbar({
        message: 'Background sync completed successfully',
        severity: 'success',
      }));
      
      // Update sync stats
      this.updateSyncStats();
    }
    
    if (event.data && event.data.type === 'BACKGROUND_SYNC_FAILURE') {
      store.dispatch(showSnackbar({
        message: `Background sync failed: ${event.data.error}`,
        severity: 'error',
      }));
    }
    
    if (event.data && event.data.type === 'CACHE_STORAGE_STATS') {
      this.syncStats.storageUsage = {
        used: event.data.usage,
        total: event.data.quota,
        percentage: event.data.percentage
      };
      
      this.notifySyncListeners();
    }
  };

  /**
   * Save entity for offline use
   */
  public saveOfflineEntity(entity: SyncableEntity): void {
    // Load current offline data
    const offlineData = this.loadOfflineData();
    
    // Check if entity already exists
    const existingIndex = offlineData.findIndex(
      (e) => e.id === entity.id && e.type === entity.type
    );
    
    if (existingIndex >= 0) {
      // Update existing entity
      offlineData[existingIndex] = {
        ...entity,
        lastModified: Date.now(),
        synced: false,
        version: (offlineData[existingIndex].version || 0) + 1,
        syncAttempts: 0,
        lastSyncAttempt: null,
      };
    } else {
      // Add new entity
      offlineData.push({
        ...entity,
        lastModified: Date.now(),
        synced: false,
        version: 1,
        syncAttempts: 0,
        lastSyncAttempt: null,
      });
    }
    
    // Save updated data
    this.saveOfflineData(offlineData);
    
    // Update sync stats
    this.updateSyncStats();
    
    // Notify user
    store.dispatch(showSnackbar({
      message: 'Data saved offline. Will sync when online.',
      severity: 'info',
    }));
  }

  /**
   * Get offline entity by id and type
   */
  public getOfflineEntity(id: string | number, type: SyncEntityType): SyncableEntity | null {
    const offlineData = this.loadOfflineData();
    return offlineData.find((e) => e.id === id && e.type === type) || null;
  }

  /**
   * Get all offline entities of a specific type
   */
  public getOfflineEntitiesByType(type: SyncEntityType): SyncableEntity[] {
    const offlineData = this.loadOfflineData();
    return offlineData.filter((e) => e.type === type);
  }

  /**
   * Get all unsynced entities
   */
  public getUnsyncedEntities(): SyncableEntity[] {
    const offlineData = this.loadOfflineData();
    return offlineData.filter((e) => !e.synced);
  }

  /**
   * Get entities with sync failures
   */
  public getFailedSyncEntities(): SyncableEntity[] {
    const offlineData = this.loadOfflineData();
    return offlineData.filter((e) => !e.synced && e.syncAttempts && e.syncAttempts >= this.maxSyncAttempts);
  }

  /**
   * Mark entity as synced
   */
  public markEntityAsSynced(id: string | number, type: SyncEntityType): void {
    const offlineData = this.loadOfflineData();
    const entityIndex = offlineData.findIndex(
      (e) => e.id === id && e.type === type
    );
    
    if (entityIndex >= 0) {
      offlineData[entityIndex].synced = true;
      offlineData[entityIndex].lastSyncAttempt = Date.now();
      this.saveOfflineData(offlineData);
      
      // Update sync stats
      this.updateSyncStats();
    }
  }

  /**
   * Delete offline entity
   */
  public deleteOfflineEntity(id: string | number, type: SyncEntityType): void {
    const offlineData = this.loadOfflineData();
    const filteredData = offlineData.filter(
      (e) => !(e.id === id && e.type === type)
    );
    
    this.saveOfflineData(filteredData);
    
    // Update sync stats
    this.updateSyncStats();
  }

  /**
   * Clear all offline data
   */
  public clearOfflineData(): void {
    localStorage.removeItem(this.localStorageKey);
    
    // Update sync stats
    this.updateSyncStats();
  }

  /**
   * Load offline data from localStorage
   */
  private loadOfflineData(): SyncableEntity[] {
    try {
      const data = localStorage.getItem(this.localStorageKey);
      if (!data) return [];
      
      // Check if data is compressed
      if (data.startsWith('COMPRESSED:')) {
        const compressedData = data.substring(11); // Remove 'COMPRESSED:' prefix
        const decompressedData = decompressFromUTF16(compressedData);
        return decompressedData ? JSON.parse(decompressedData) : [];
      } else {
        return JSON.parse(data);
      }
    } catch (error) {
      console.error('Failed to load offline data:', error);
      return [];
    }
  }

  /**
   * Save offline data to localStorage
   */
  private saveOfflineData(data: SyncableEntity[]): void {
    try {
      let dataToSave: string;
      
      // Compress data if enabled
      if (this.compressionEnabled) {
        const jsonData = JSON.stringify(data);
        const compressedData = compressToUTF16(jsonData);
        dataToSave = `COMPRESSED:${compressedData}`;
      } else {
        dataToSave = JSON.stringify(data);
      }
      
      localStorage.setItem(this.localStorageKey, dataToSave);
    } catch (error) {
      console.error('Failed to save offline data:', error);
      
      // If storage is full, try to clear old synced data
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        this.clearSyncedData();
        
        // Try again
        try {
          let dataToSave: string;
          
          // Compress data if enabled
          if (this.compressionEnabled) {
            const jsonData = JSON.stringify(data);
            const compressedData = compressToUTF16(jsonData);
            dataToSave = `COMPRESSED:${compressedData}`;
          } else {
            dataToSave = JSON.stringify(data);
          }
          
          localStorage.setItem(this.localStorageKey, dataToSave);
        } catch (retryError) {
          console.error('Failed to save offline data after cleanup:', retryError);
          
          // If still failing, try to save without compression
          if (this.compressionEnabled) {
            try {
              localStorage.setItem(this.localStorageKey, JSON.stringify(data));
            } catch (finalError) {
              console.error('Failed to save offline data without compression:', finalError);
              
              // Last resort: Try to save only essential data
              this.saveEssentialDataOnly(data);
            }
          } else {
            // Last resort: Try to save only essential data
            this.saveEssentialDataOnly(data);
          }
        }
      }
    }
  }

  /**
   * Save only essential data when storage is critically full
   */
  private saveEssentialDataOnly(data: SyncableEntity[]): void {
    try {
      // Keep only unsynced data with minimal properties
      const essentialData = data
        .filter(e => !e.synced)
        .map(e => ({
          id: e.id,
          type: e.type,
          data: e.data,
          lastModified: e.lastModified,
          synced: false
        }));
      
      localStorage.setItem(this.localStorageKey, JSON.stringify(essentialData));
      
      store.dispatch(showSnackbar({
        message: 'Storage space is limited. Only essential offline data was saved.',
        severity: 'warning',
      }));
    } catch (error) {
      console.error('Failed to save essential offline data:', error);
      
      store.dispatch(showSnackbar({
        message: 'Failed to save offline data. Storage is full.',
        severity: 'error',
      }));
    }
  }

  /**
   * Clear synced data to free up space
   */
  private clearSyncedData(): void {
    const offlineData = this.loadOfflineData();
    const unsyncedData = offlineData.filter((e) => !e.synced);
    this.saveOfflineData(unsyncedData);
    
    store.dispatch(showSnackbar({
      message: 'Cleared synced data to free up storage space.',
      severity: 'info',
    }));
  }

  /**
   * Update storage statistics
   */
  private updateStorageStats = async (): Promise<void> => {
    if (navigator.storage && navigator.storage.estimate) {
      try {
        const estimate = await navigator.storage.estimate();
        this.syncStats.storageUsage = {
          used: Math.round((estimate.usage || 0) / 1024 / 1024 * 100) / 100, // MB
          total: Math.round((estimate.quota || 0) / 1024 / 1024 * 100) / 100, // MB
          percentage: Math.round(((estimate.usage || 0) / (estimate.quota || 1)) * 100)
        };
        
        this.notifySyncListeners();
      } catch (error) {
        console.error('Failed to get storage estimate:', error);
      }
    }
  };

  /**
   * Update sync statistics
   */
  private updateSyncStats(): void {
    const offlineData = this.loadOfflineData();
    
    this.syncStats.totalEntities = offlineData.length;
    this.syncStats.syncedEntities = offlineData.filter(e => e.synced).length;
    this.syncStats.pendingEntities = offlineData.filter(e => !e.synced).length;
    this.syncStats.failedEntities = offlineData.filter(
      e => !e.synced && e.syncAttempts && e.syncAttempts >= this.maxSyncAttempts
    ).length;
    
    this.notifySyncListeners();
  }

  /**
   * Register a sync listener
   */
  public registerSyncListener(listener: (stats: SyncStats) => void): () => void {
    this.syncListeners.push(listener);
    
    // Immediately notify with current stats
    listener(this.syncStats);
    
    // Return unsubscribe function
    return () => {
      this.syncListeners = this.syncListeners.filter(l => l !== listener);
    };
  }

  /**
   * Notify all sync listeners
   */
  private notifySyncListeners(): void {
    this.syncListeners.forEach(listener => {
      listener(this.syncStats);
    });
  }

  /**
   * Get current sync statistics
   */
  public getSyncStats(): SyncStats {
    return { ...this.syncStats };
  }

  /**
   * Toggle data compression
   */
  public toggleCompression(enabled: boolean): void {
    this.compressionEnabled = enabled;
    
    // Re-save data with new compression setting
    const data = this.loadOfflineData();
    this.saveOfflineData(data);
  }

  /**
   * Set conflict resolution strategy for an entity
   */
  public setConflictResolution(
    id: string | number,
    type: SyncEntityType,
    strategy: ConflictResolutionStrategy
  ): void {
    const offlineData = this.loadOfflineData();
    const entityIndex = offlineData.findIndex(
      (e) => e.id === id && e.type === type
    );
    
    if (entityIndex >= 0) {
      offlineData[entityIndex].conflictResolution = strategy;
      this.saveOfflineData(offlineData);
    }
  }

  /**
   * Reset sync attempts for failed entities
   */
  public resetSyncAttempts(): void {
    const offlineData = this.loadOfflineData();
    let updated = false;
    
    offlineData.forEach(entity => {
      if (!entity.synced && entity.syncAttempts && entity.syncAttempts >= this.maxSyncAttempts) {
        entity.syncAttempts = 0;
        entity.lastSyncAttempt = null;
        updated = true;
      }
    });
    
    if (updated) {
      this.saveOfflineData(offlineData);
      this.updateSyncStats();
      
      store.dispatch(showSnackbar({
        message: 'Reset sync attempts for failed items.',
        severity: 'info',
      }));
    }
  }

  /**
   * Manually trigger sync
   */
  public manualSync(): Promise<void> {
    return this.syncOfflineData(true);
  }

  /**
   * Sync offline data with server
   */
  private syncOfflineData = async (manual: boolean = false): Promise<void> => {
    // Skip if offline or sync already in progress
    if (!navigator.onLine || this.syncInProgress) {
      return;
    }
    
    this.syncInProgress = true;
    this.syncStats.lastSyncAttempt = Date.now();
    this.notifySyncListeners();
    
    try {
      const unsyncedEntities = this.getUnsyncedEntities();
      
      if (unsyncedEntities.length === 0) {
        return;
      }
      
      if (manual) {
        store.dispatch(showSnackbar({
          message: `Syncing ${unsyncedEntities.length} items...`,
          severity: 'info',
        }));
      }
      
      let successCount = 0;
      
      for (const entity of unsyncedEntities) {
        try {
          // Skip entities that have exceeded max sync attempts
          if (entity.syncAttempts && entity.syncAttempts >= this.maxSyncAttempts) {
            continue;
          }
          
          // Update sync attempts
          const offlineData = this.loadOfflineData();
          const entityIndex = offlineData.findIndex(
            (e) => e.id === entity.id && e.type === entity.type
          );
          
          if (entityIndex >= 0) {
            offlineData[entityIndex].syncAttempts = (offlineData[entityIndex].syncAttempts || 0) + 1;
            offlineData[entityIndex].lastSyncAttempt = Date.now();
            this.saveOfflineData(offlineData);
          }
          
          // Sync based on entity type
          switch (entity.type) {
            case SyncEntityType.GRADE:
              await this.syncGrade(entity);
              break;
            case SyncEntityType.ATTENDANCE:
              await this.syncAttendance(entity);
              break;
            case SyncEntityType.EXAM_TIMETABLE:
              await this.syncExamTimetable(entity);
              break;
            case SyncEntityType.USER_PROFILE:
              await this.syncUserProfile(entity);
              break;
            case SyncEntityType.COURSE:
              await this.syncCourse(entity);
              break;
            case SyncEntityType.STUDENT:
              await this.syncStudent(entity);
              break;
            case SyncEntityType.RESULT:
              await this.syncResult(entity);
              break;
          }
          
          // Mark as synced
          this.markEntityAsSynced(entity.id, entity.type);
          successCount++;
        } catch (error) {
          console.error(`Failed to sync ${entity.type} with id ${entity.id}:`, error);
        }
      }
      
      if (successCount > 0) {
        this.syncStats.lastSuccessfulSync = Date.now();
        this.notifySyncListeners();
        
        if (manual) {
          store.dispatch(showSnackbar({
            message: `Successfully synced ${successCount} of ${unsyncedEntities.length} items`,
            severity: successCount === unsyncedEntities.length ? 'success' : 'warning',
          }));
        }
      } else if (manual && unsyncedEntities.length > 0) {
        store.dispatch(showSnackbar({
          message: 'Failed to sync items. Will retry later.',
          severity: 'error',
        }));
      }
    } finally {
      this.syncInProgress = false;
      this.updateSyncStats();
    }
  };

  /**
   * Sync grade data
   */
  private async syncGrade(entity: SyncableEntity): Promise<void> {
    // Check for server version first to handle conflicts
    try {
      const response = await apiClient.get(`/api/grades/${entity.id}/`);
      const serverEntity = response.data;
      
      // Check for conflicts
      if (serverEntity.lastModified > entity.data.lastModified) {
        // Server has newer version
        switch (entity.conflictResolution || ConflictResolutionStrategy.NEWEST_WINS) {
          case ConflictResolutionStrategy.SERVER_WINS:
            // Do nothing, server version wins
            return;
            
          case ConflictResolutionStrategy.CLIENT_WINS:
            // Continue with update, client wins
            break;
            
          case ConflictResolutionStrategy.NEWEST_WINS:
            // Server has newer version, so return
            return;
            
          case ConflictResolutionStrategy.MANUAL:
            // Store both versions for manual resolution
            this.storeConflict(entity, serverEntity);
            return;
        }
      }
      
      // No conflict or client wins, proceed with update
      await apiClient.put(`/api/grades/${entity.id}/`, entity.data);
    } catch (error: any) {
      // If 404, entity doesn't exist on server yet
      if (error.response && error.response.status === 404) {
        await apiClient.post('/api/grades/', entity.data);
      } else {
        throw error;
      }
    }
  }

  /**
   * Sync attendance data
   */
  private async syncAttendance(entity: SyncableEntity): Promise<void> {
    // Implementation similar to syncGrade
    // This is a placeholder for the actual implementation
    console.log('Syncing attendance:', entity);
  }

  /**
   * Sync exam timetable data
   */
  private async syncExamTimetable(entity: SyncableEntity): Promise<void> {
    // Implementation similar to syncGrade
    // This is a placeholder for the actual implementation
    console.log('Syncing exam timetable:', entity);
  }

  /**
   * Sync user profile data
   */
  private async syncUserProfile(entity: SyncableEntity): Promise<void> {
    // Implementation similar to syncGrade
    // This is a placeholder for the actual implementation
    console.log('Syncing user profile:', entity);
  }

  /**
   * Sync course data
   */
  private async syncCourse(entity: SyncableEntity): Promise<void> {
    // Implementation similar to syncGrade
    // This is a placeholder for the actual implementation
    console.log('Syncing course:', entity);
  }

  /**
   * Sync student data
   */
  private async syncStudent(entity: SyncableEntity): Promise<void> {
    // Implementation similar to syncGrade
    // This is a placeholder for the actual implementation
    console.log('Syncing student:', entity);
  }

  /**
   * Sync result data
   */
  private async syncResult(entity: SyncableEntity): Promise<void> {
    // Implementation similar to syncGrade
    // This is a placeholder for the actual implementation
    console.log('Syncing result:', entity);
  }

  /**
   * Store conflict for manual resolution
   */
  private storeConflict(clientEntity: SyncableEntity, serverEntity: any): void {
    const conflictKey = `conflict_${clientEntity.type}_${clientEntity.id}`;
    
    try {
      localStorage.setItem(conflictKey, JSON.stringify({
        clientVersion: clientEntity,
        serverVersion: serverEntity,
        timestamp: Date.now()
      }));
    } catch (error) {
      console.error('Failed to store conflict:', error);
    }
  }

  /**
   * Get all stored conflicts
   */
  public getStoredConflicts(): Array<{
    entityId: string | number;
    entityType: SyncEntityType;
    clientVersion: any;
    serverVersion: any;
    timestamp: number;
  }> {
    const conflicts = [];
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      
      if (key && key.startsWith('conflict_')) {
        try {
          const conflict = JSON.parse(localStorage.getItem(key) || '');
          const [, type, id] = key.split('_');
          
          conflicts.push({
            entityId: id,
            entityType: type as SyncEntityType,
            clientVersion: conflict.clientVersion,
            serverVersion: conflict.serverVersion,
            timestamp: conflict.timestamp
          });
        } catch (error) {
          console.error('Failed to parse conflict:', error);
        }
      }
    }
    
    return conflicts;
  }

  /**
   * Resolve a conflict
   */
  public resolveConflict(
    entityId: string | number,
    entityType: SyncEntityType,
    resolution: 'client' | 'server'
  ): void {
    const conflictKey = `conflict_${entityType}_${entityId}`;
    
    try {
      const conflictData = localStorage.getItem(conflictKey);
      
      if (!conflictData) {
        return;
      }
      
      const conflict = JSON.parse(conflictData);
      
      if (resolution === 'client') {
        // Use client version
        this.saveOfflineEntity({
          ...conflict.clientVersion,
          conflictResolution: ConflictResolutionStrategy.CLIENT_WINS
        });
      } else {
        // Use server version - no need to sync
        const offlineData = this.loadOfflineData();
        const filteredData = offlineData.filter(
          (e) => !(e.id === entityId && e.type === entityType)
        );
        this.saveOfflineData(filteredData);
      }
      
      // Remove conflict
      localStorage.removeItem(conflictKey);
    } catch (error) {
      console.error('Failed to resolve conflict:', error);
    }
  }
}

export default SyncService.getInstance();