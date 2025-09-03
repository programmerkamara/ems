import { store } from '../redux/store';
import { showSnackbar } from '../redux/slices/uiSlice';
import { compressToUTF16, decompressFromUTF16 } from 'lz-string';

/**
 * Interface for pending request
 */
export interface PendingRequest {
  id: string;
  url: string;
  method: string;
  data: any;
  headers: any;
  timestamp: number;
  priority: number;
  retries: number;
  lastRetry: number | null;
  status: 'pending' | 'processing' | 'failed' | 'success';
  error?: string;
}

/**
 * Interface for network status
 */
export interface NetworkStatus {
  isOnline: boolean;
  lastOnlineChange: number | null;
  connectionType: string | null;
  connectionQuality: 'unknown' | 'poor' | 'good' | 'excellent';
  lastPingTime: number | null;
  pingLatency: number | null;
}

/**
 * Utility class for managing offline functionality
 */
export class OfflineManager {
  private static instance: OfflineManager;
  private networkStatus: NetworkStatus = {
    isOnline: navigator.onLine,
    lastOnlineChange: null,
    connectionType: null,
    connectionQuality: 'unknown',
    lastPingTime: null,
    pingLatency: null
  };
  private pendingRequests: PendingRequest[] = [];
  private syncInProgress: boolean = false;
  private maxRetries: number = 5;
  private retryDelays: number[] = [5000, 15000, 30000, 60000, 300000]; // Increasing backoff
  private compressionEnabled: boolean = true;
  private healthCheckEndpoint: string = '/api/health-check';
  private statusListeners: Array<(status: NetworkStatus) => void> = [];
  private requestListeners: Array<(requests: PendingRequest[]) => void> = [];
  private pingInterval: number | null = null;
  private checkConnectionInterval: number | null = null;

  private constructor() {
    // Load pending requests from localStorage
    this.loadPendingRequests();
    
    // Add event listeners for online/offline events
    window.addEventListener('online', this.handleOnline);
    window.addEventListener('offline', this.handleOffline);
    
    // Check connection status periodically
    this.checkConnectionInterval = window.setInterval(this.checkConnection, 30000);
    
    // Initial connection check
    this.checkConnection();
    
    // Try to get connection information if available
    this.getConnectionInfo();
    
    // Listen for connection changes if available
    if ('connection' in navigator && navigator.connection) {
      const connection = navigator.connection as any;
      connection.addEventListener('change', this.handleConnectionChange);
    }
    
    // Start ping interval
    this.pingInterval = window.setInterval(this.pingServer, 60000);
    
    // Listen for service worker messages
    navigator.serviceWorker?.addEventListener('message', this.handleServiceWorkerMessage);
  }

  /**
   * Get the singleton instance
   */
  public static getInstance(): OfflineManager {
    if (!OfflineManager.instance) {
      OfflineManager.instance = new OfflineManager();
    }
    return OfflineManager.instance;
  }

  /**
   * Handle online event
   */
  private handleOnline = () => {
    this.networkStatus.isOnline = true;
    this.networkStatus.lastOnlineChange = Date.now();
    this.notifyStatusListeners();
    
    store.dispatch(showSnackbar({
      message: 'You are back online!',
      severity: 'success'
    }));
    
    // Sync pending requests
    this.syncPendingRequests();
    
    // Ping server to verify connection
    this.pingServer();
  };

  /**
   * Handle offline event
   */
  private handleOffline = () => {
    this.networkStatus.isOnline = false;
    this.networkStatus.lastOnlineChange = Date.now();
    this.notifyStatusListeners();
    
    store.dispatch(showSnackbar({
      message: 'You are offline. Changes will be saved locally and synced when you reconnect.',
      severity: 'warning'
    }));
  };

  /**
   * Handle connection change event
   */
  private handleConnectionChange = () => {
    this.getConnectionInfo();
    this.notifyStatusListeners();
  };

  /**
   * Get connection information
   */
  private getConnectionInfo = () => {
    if ('connection' in navigator && navigator.connection) {
      const connection = navigator.connection as any;
      
      this.networkStatus.connectionType = connection.type || null;
      
      // Determine connection quality
      if (connection.downlink !== undefined) {
        if (connection.downlink < 0.5) {
          this.networkStatus.connectionQuality = 'poor';
        } else if (connection.downlink < 2) {
          this.networkStatus.connectionQuality = 'good';
        } else {
          this.networkStatus.connectionQuality = 'excellent';
        }
      }
    }
  };

  /**
   * Ping server to check actual connectivity
   */
  private pingServer = async () => {
    if (!this.networkStatus.isOnline) return;
    
    const startTime = Date.now();
    
    try {
      const response = await fetch(this.healthCheckEndpoint, { 
        method: 'HEAD',
        cache: 'no-store'
      });
      
      if (response.ok) {
        const endTime = Date.now();
        this.networkStatus.pingLatency = endTime - startTime;
        this.networkStatus.lastPingTime = endTime;
        this.notifyStatusListeners();
      }
    } catch (error) {
      console.warn('Ping failed:', error);
    }
  };

  /**
   * Handle service worker messages
   */
  private handleServiceWorkerMessage = (event: MessageEvent) => {
    if (event.data && event.data.type === 'BACKGROUND_SYNC_SUCCESS') {
      // Remove successfully synced requests
      const url = event.data.url;
      this.removeRequestByUrl(url);
    }
  };

  /**
   * Check connection status
   */
  private checkConnection = async () => {
    try {
      const response = await fetch(this.healthCheckEndpoint, { 
        method: 'HEAD',
        cache: 'no-store',
        // Set a short timeout to detect poor connections
        signal: AbortSignal.timeout(5000)
      });
      
      const wasOffline = !this.networkStatus.isOnline;
      this.networkStatus.isOnline = response.ok;
      
      if (wasOffline && this.networkStatus.isOnline) {
        this.handleOnline();
      } else if (!wasOffline && !this.networkStatus.isOnline) {
        this.handleOffline();
      }
    } catch (error) {
      if (this.networkStatus.isOnline) {
        this.networkStatus.isOnline = false;
        this.handleOffline();
      }
    }
  };

  /**
   * Add a request to the pending queue
   */
  public addPendingRequest(url: string, method: string, data: any, headers: any, priority: number = 1): string {
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    
    const request: PendingRequest = {
      id: requestId,
      url,
      method,
      data,
      headers,
      timestamp: Date.now(),
      priority,
      retries: 0,
      lastRetry: null,
      status: 'pending'
    };
    
    this.pendingRequests.push(request);
    this.savePendingRequests();
    this.notifyRequestListeners();
    
    store.dispatch(showSnackbar({
      message: 'Request saved offline. It will be processed when you reconnect.',
      severity: 'info'
    }));
    
    return requestId;
  }

  /**
   * Remove a request by URL
   */
  private removeRequestByUrl(url: string): void {
    const initialCount = this.pendingRequests.length;
    this.pendingRequests = this.pendingRequests.filter(req => req.url !== url);
    
    if (initialCount !== this.pendingRequests.length) {
      this.savePendingRequests();
      this.notifyRequestListeners();
    }
  }

  /**
   * Remove a request by ID
   */
  public removeRequest(id: string): void {
    const initialCount = this.pendingRequests.length;
    this.pendingRequests = this.pendingRequests.filter(req => req.id !== id);
    
    if (initialCount !== this.pendingRequests.length) {
      this.savePendingRequests();
      this.notifyRequestListeners();
    }
  }

  /**
   * Update request status
   */
  private updateRequestStatus(id: string, status: 'pending' | 'processing' | 'failed' | 'success', error?: string): void {
    const requestIndex = this.pendingRequests.findIndex(req => req.id === id);
    
    if (requestIndex >= 0) {
      this.pendingRequests[requestIndex].status = status;
      
      if (error) {
        this.pendingRequests[requestIndex].error = error;
      }
      
      this.savePendingRequests();
      this.notifyRequestListeners();
    }
  }

  /**
   * Save pending requests to localStorage
   */
  private savePendingRequests(): void {
    try {
      let dataToSave: string;
      
      // Compress data if enabled
      if (this.compressionEnabled) {
        const jsonData = JSON.stringify(this.pendingRequests);
        const compressedData = compressToUTF16(jsonData);
        dataToSave = `COMPRESSED:${compressedData}`;
      } else {
        dataToSave = JSON.stringify(this.pendingRequests);
      }
      
      localStorage.setItem('pendingRequests', dataToSave);
    } catch (error) {
      console.error('Failed to save pending requests to localStorage:', error);
      
      // If storage is full, try to remove completed requests
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        this.cleanupCompletedRequests();
        
        // Try again
        try {
          localStorage.setItem('pendingRequests', JSON.stringify(this.pendingRequests));
        } catch (retryError) {
          console.error('Failed to save pending requests after cleanup:', retryError);
        }
      }
    }
  }

  /**
   * Load pending requests from localStorage
   */
  private loadPendingRequests(): void {
    try {
      const savedRequests = localStorage.getItem('pendingRequests');
      
      if (!savedRequests) {
        this.pendingRequests = [];
        return;
      }
      
      // Check if data is compressed
      if (savedRequests.startsWith('COMPRESSED:')) {
        const compressedData = savedRequests.substring(11); // Remove 'COMPRESSED:' prefix
        const decompressedData = decompressFromUTF16(compressedData);
        this.pendingRequests = decompressedData ? JSON.parse(decompressedData) : [];
      } else {
        this.pendingRequests = JSON.parse(savedRequests);
      }
    } catch (error) {
      console.error('Failed to load pending requests from localStorage:', error);
      this.pendingRequests = [];
    }
  }

  /**
   * Clean up completed requests
   */
  private cleanupCompletedRequests(): void {
    this.pendingRequests = this.pendingRequests.filter(req => req.status !== 'success');
  }

  /**
   * Sync pending requests when online
   */
  public syncPendingRequests = async () => {
    if (!this.networkStatus.isOnline || this.syncInProgress || this.pendingRequests.length === 0) {
      return;
    }
    
    this.syncInProgress = true;
    
    try {
      // Sort requests by priority (higher first) and timestamp (older first)
      const sortedRequests = [...this.pendingRequests]
        .filter(req => req.status === 'pending')
        .sort((a, b) => {
          if (a.priority !== b.priority) {
            return b.priority - a.priority; // Higher priority first
          }
          return a.timestamp - b.timestamp; // Older first
        });
      
      if (sortedRequests.length === 0) {
        return;
      }
      
      store.dispatch(showSnackbar({
        message: `Syncing ${sortedRequests.length} pending requests...`,
        severity: 'info'
      }));
      
      let successCount = 0;
      
      for (const request of sortedRequests) {
        // Skip if we went offline during processing
        if (!this.networkStatus.isOnline) {
          break;
        }
        
        // Update status to processing
        this.updateRequestStatus(request.id, 'processing');
        
        try {
          // Check if we should retry based on retries and backoff
          if (request.retries > 0 && request.lastRetry) {
            const retryIndex = Math.min(request.retries - 1, this.retryDelays.length - 1);
            const retryDelay = this.retryDelays[retryIndex];
            const timeSinceLastRetry = Date.now() - request.lastRetry;
            
            if (timeSinceLastRetry < retryDelay) {
              // Not time to retry yet
              this.updateRequestStatus(request.id, 'pending');
              continue;
            }
          }
          
          // Attempt to send the request
          const response = await fetch(request.url, {
            method: request.method,
            headers: {
              'Content-Type': 'application/json',
              ...request.headers
            },
            body: JSON.stringify(request.data)
          });
          
          if (response.ok) {
            // Request succeeded
            this.updateRequestStatus(request.id, 'success');
            successCount++;
          } else {
            // Request failed with HTTP error
            const errorText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errorText}`);
          }
        } catch (error: any) {
          console.error('Failed to sync request:', error);
          
          // Update retry information
          const requestIndex = this.pendingRequests.findIndex(req => req.id === request.id);
          
          if (requestIndex >= 0) {
            this.pendingRequests[requestIndex].retries++;
            this.pendingRequests[requestIndex].lastRetry = Date.now();
            this.pendingRequests[requestIndex].status = 'failed';
            this.pendingRequests[requestIndex].error = error.message;
            
            // If max retries exceeded, mark as permanently failed
            if (this.pendingRequests[requestIndex].retries > this.maxRetries) {
              this.pendingRequests[requestIndex].status = 'failed';
            } else {
              this.pendingRequests[requestIndex].status = 'pending';
            }
          }
          
          this.savePendingRequests();
          this.notifyRequestListeners();
        }
      }
      
      // Clean up successful requests
      this.cleanupCompletedRequests();
      
      // Notify user of results
      if (successCount > 0) {
        store.dispatch(showSnackbar({
          message: `Synced ${successCount} of ${sortedRequests.length} requests.`,
          severity: successCount === sortedRequests.length ? 'success' : 'warning'
        }));
      }
      
      // If we have service worker, try to trigger background sync
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
          type: 'SYNC_NOW'
        });
      }
    } finally {
      this.syncInProgress = false;
    }
  };

  /**
   * Register a status listener
   */
  public registerStatusListener(listener: (status: NetworkStatus) => void): () => void {
    this.statusListeners.push(listener);
    
    // Immediately notify with current status
    listener(this.networkStatus);
    
    // Return unsubscribe function
    return () => {
      this.statusListeners = this.statusListeners.filter(l => l !== listener);
    };
  }

  /**
   * Register a request listener
   */
  public registerRequestListener(listener: (requests: PendingRequest[]) => void): () => void {
    this.requestListeners.push(listener);
    
    // Immediately notify with current requests
    listener(this.pendingRequests);
    
    // Return unsubscribe function
    return () => {
      this.requestListeners = this.requestListeners.filter(l => l !== listener);
    };
  }

  /**
   * Notify all status listeners
   */
  private notifyStatusListeners(): void {
    this.statusListeners.forEach(listener => {
      listener(this.networkStatus);
    });
  }

  /**
   * Notify all request listeners
   */
  private notifyRequestListeners(): void {
    this.requestListeners.forEach(listener => {
      listener(this.pendingRequests);
    });
  }

  /**
   * Get the current network status
   */
  public getNetworkStatus(): NetworkStatus {
    return { ...this.networkStatus };
  }

  /**
   * Get the current online status
   */
  public isNetworkOnline(): boolean {
    return this.networkStatus.isOnline;
  }

  /**
   * Get all pending requests
   */
  public getPendingRequests(): PendingRequest[] {
    return [...this.pendingRequests];
  }

  /**
   * Get the number of pending requests
   */
  public getPendingRequestCount(): number {
    return this.pendingRequests.filter(req => req.status === 'pending').length;
  }

  /**
   * Get the number of failed requests
   */
  public getFailedRequestCount(): number {
    return this.pendingRequests.filter(req => req.status === 'failed').length;
  }

  /**
   * Reset failed requests to pending
   */
  public resetFailedRequests(): void {
    let updated = false;
    
    this.pendingRequests.forEach(request => {
      if (request.status === 'failed') {
        request.status = 'pending';
        request.retries = 0;
        request.lastRetry = null;
        updated = true;
      }
    });
    
    if (updated) {
      this.savePendingRequests();
      this.notifyRequestListeners();
      
      store.dispatch(showSnackbar({
        message: 'Failed requests have been reset and will be retried.',
        severity: 'info'
      }));
    }
  }

  /**
   * Clear all pending requests
   */
  public clearPendingRequests(): void {
    this.pendingRequests = [];
    this.savePendingRequests();
    this.notifyRequestListeners();
  }

  /**
   * Toggle data compression
   */
  public toggleCompression(enabled: boolean): void {
    this.compressionEnabled = enabled;
    
    // Re-save data with new compression setting
    this.savePendingRequests();
  }

  /**
   * Set health check endpoint
   */
  public setHealthCheckEndpoint(endpoint: string): void {
    this.healthCheckEndpoint = endpoint;
  }

  /**
   * Clean up resources
   */
  public cleanup(): void {
    // Clear intervals
    if (this.pingInterval !== null) {
      window.clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
    
    if (this.checkConnectionInterval !== null) {
      window.clearInterval(this.checkConnectionInterval);
      this.checkConnectionInterval = null;
    }
    
    // Remove event listeners
    window.removeEventListener('online', this.handleOnline);
    window.removeEventListener('offline', this.handleOffline);
    
    if ('connection' in navigator && navigator.connection) {
      const connection = navigator.connection as any;
      connection.removeEventListener('change', this.handleConnectionChange);
    }
    
    navigator.serviceWorker?.removeEventListener('message', this.handleServiceWorkerMessage);
  }
}

export default OfflineManager.getInstance();