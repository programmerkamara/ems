import React, { useState, useEffect } from 'react';
import {
  Snackbar,
  Alert,
  AlertTitle,
  Box,
  Typography,
  Paper,
  LinearProgress,
  IconButton,
  Tooltip,
  Divider,
  Collapse,
  Badge,
  Chip,
  Button,
  CircularProgress,
  useTheme,
} from '@mui/material';
import {
  WifiOff as WifiOffIcon,
  Wifi as WifiIcon,
  Sync as SyncIcon,
  CloudDone as CloudDoneIcon,
  CloudOff as CloudOffIcon,
  Close as CloseIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Warning as WarningIcon,
  SignalCellular0Bar as SignalWeakIcon,
  SignalCellular4Bar as SignalStrongIcon,
  SignalCellularAlt as SignalMediumIcon,
  Storage as StorageIcon,
  Refresh as RefreshIcon,
  Delete as DeleteIcon,
  Info as InfoIcon,
} from '@mui/icons-material';
import offlineManager, { NetworkStatus as NetworkStatusType, PendingRequest } from '../../utils/offlineManager';
import syncService, { SyncStats } from '../../utils/syncService';
import { formatDistanceToNow } from 'date-fns';

interface NetworkStatusProps {
  position?: {
    vertical: 'top' | 'bottom';
    horizontal: 'left' | 'center' | 'right';
  };
  showSnackbar?: boolean;
  showFloatingIndicator?: boolean;
  showDetailedStats?: boolean;
}

/**
 * Component for displaying network status and offline indicators
 */
const NetworkStatus: React.FC<NetworkStatusProps> = ({
  position = { vertical: 'bottom', horizontal: 'left' },
  showSnackbar = true,
  showFloatingIndicator = true,
  showDetailedStats = false,
}) => {
  const theme = useTheme();
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [showOnlineSnackbar, setShowOnlineSnackbar] = useState<boolean>(false);
  const [showOfflineSnackbar, setShowOfflineSnackbar] = useState<boolean>(false);
  const [networkStatus, setNetworkStatus] = useState<NetworkStatusType>({
    isOnline: navigator.onLine,
    lastOnlineChange: null,
    connectionType: null,
    connectionQuality: 'unknown',
    lastPingTime: null,
    pingLatency: null
  });
  const [pendingRequests, setPendingRequests] = useState<PendingRequest[]>([]);
  const [syncStats, setSyncStats] = useState<SyncStats>({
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
  });
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncProgress, setSyncProgress] = useState<number>(0);

  // Update network status
  useEffect(() => {
    // Register listeners
    const unregisterStatusListener = offlineManager.registerStatusListener(status => {
      setNetworkStatus(status);
    });
    
    const unregisterRequestListener = offlineManager.registerRequestListener(requests => {
      setPendingRequests(requests);
    });
    
    const unregisterSyncListener = syncService.registerSyncListener(stats => {
      setSyncStats(stats);
    });
    
    // Show appropriate snackbar on mount if offline
    if (!navigator.onLine && showSnackbar) {
      setShowOfflineSnackbar(true);
    }
    
    // Cleanup
    return () => {
      unregisterStatusListener();
      unregisterRequestListener();
      unregisterSyncListener();
    };
  }, [showSnackbar]);

  // Update snackbars when online status changes
  useEffect(() => {
    if (networkStatus.isOnline && networkStatus.lastOnlineChange && showSnackbar) {
      setShowOnlineSnackbar(true);
      setShowOfflineSnackbar(false);
    } else if (!networkStatus.isOnline && networkStatus.lastOnlineChange && showSnackbar) {
      setShowOfflineSnackbar(true);
      setShowOnlineSnackbar(false);
    }
  }, [networkStatus.isOnline, networkStatus.lastOnlineChange, showSnackbar]);

  // Handle manual sync
  const handleManualSync = async () => {
    if (!networkStatus.isOnline || isSyncing) return;

    setIsSyncing(true);
    setSyncProgress(0);

    try {
      // Start progress animation
      const progressInterval = setInterval(() => {
        setSyncProgress(prev => Math.min(prev + 5, 95));
      }, 300);

      // Perform actual sync
      await Promise.all([
        offlineManager.syncPendingRequests(),
        syncService.manualSync()
      ]);

      // Clear interval and complete progress
      clearInterval(progressInterval);
      setSyncProgress(100);
    } catch (error) {
      console.error('Sync failed:', error);
    } finally {
      // Reset syncing state after a delay
      setTimeout(() => {
        setIsSyncing(false);
        setSyncProgress(0);
      }, 1000);
    }
  };

  // Handle reset failed requests
  const handleResetFailed = () => {
    offlineManager.resetFailedRequests();
    syncService.resetSyncAttempts();
  };

  // Get connection quality icon
  const getConnectionQualityIcon = () => {
    switch (networkStatus.connectionQuality) {
      case 'poor':
        return <SignalWeakIcon fontSize="small" />;
      case 'good':
        return <SignalMediumIcon fontSize="small" />;
      case 'excellent':
        return <SignalStrongIcon fontSize="small" />;
      default:
        return <SignalMediumIcon fontSize="small" />;
    }
  };

  // Format time ago
  const formatTimeAgo = (timestamp: number | null) => {
    if (!timestamp) return 'Never';
    return formatDistanceToNow(timestamp, { addSuffix: true });
  };

  // Calculate total pending items
  const totalPendingItems = pendingRequests.filter(r => r.status === 'pending').length + syncStats.pendingEntities;
  const totalFailedItems = pendingRequests.filter(r => r.status === 'failed').length + syncStats.failedEntities;

  // Don't show anything if online and no pending items and not expanded
  if (networkStatus.isOnline && totalPendingItems === 0 && totalFailedItems === 0 && !isSyncing && !showFloatingIndicator && !isExpanded) {
    return null;
  }

  return (
    <>
      {/* Online Snackbar */}
      <Snackbar
        open={showOnlineSnackbar}
        autoHideDuration={6000}
        onClose={() => setShowOnlineSnackbar(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          severity="success"
          onClose={() => setShowOnlineSnackbar(false)}
          icon={<WifiIcon />}
        >
          <AlertTitle>You're back online</AlertTitle>
          {totalPendingItems > 0
            ? `Syncing ${totalPendingItems} pending items...`
            : 'All data is synchronized'}
        </Alert>
      </Snackbar>

      {/* Offline Snackbar */}
      <Snackbar
        open={showOfflineSnackbar}
        autoHideDuration={6000}
        onClose={() => setShowOfflineSnackbar(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          severity="warning"
          onClose={() => setShowOfflineSnackbar(false)}
          icon={<WifiOffIcon />}
        >
          <AlertTitle>You're offline</AlertTitle>
          You can continue working. Changes will be saved locally and synced when you reconnect.
        </Alert>
      </Snackbar>

      {/* Floating Indicator */}
      {showFloatingIndicator && (
        <Paper
          elevation={3}
          sx={{
            position: 'fixed',
            [position.vertical]: 16,
            [position.horizontal]: 16,
            zIndex: 1300,
            borderRadius: 2,
            overflow: 'hidden',
            width: 300,
            opacity: 0.95,
          }}
        >
          <Box
            sx={{
              p: 2,
              bgcolor: networkStatus.isOnline ? 'success.light' : 'warning.light',
              color: networkStatus.isOnline ? 'success.contrastText' : 'warning.contrastText',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              {networkStatus.isOnline ? <WifiIcon sx={{ mr: 1 }} /> : <WifiOffIcon sx={{ mr: 1 }} />}
              <Typography variant="subtitle2">
                {networkStatus.isOnline ? 'Online' : 'Offline'}
              </Typography>
              {networkStatus.isOnline && networkStatus.connectionQuality !== 'unknown' && (
                <Tooltip title={`Connection quality: ${networkStatus.connectionQuality}`}>
                  <Box sx={{ display: 'flex', alignItems: 'center', ml: 1 }}>
                    {getConnectionQualityIcon()}
                  </Box>
                </Tooltip>
              )}
            </Box>
            <Box>
              {networkStatus.isOnline && (totalPendingItems > 0 || totalFailedItems > 0) && (
                <Tooltip title="Sync now">
                  <IconButton
                    size="small"
                    onClick={handleManualSync}
                    disabled={isSyncing}
                    sx={{ color: 'inherit' }}
                  >
                    <SyncIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
              <Tooltip title={isExpanded ? "Show less" : "Show more"}>
                <IconButton
                  size="small"
                  onClick={() => setIsExpanded(!isExpanded)}
                  sx={{ color: 'inherit' }}
                >
                  {isExpanded ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                </IconButton>
              </Tooltip>
              <IconButton
                size="small"
                onClick={() => {
                  setShowOfflineSnackbar(false);
                  setShowOnlineSnackbar(false);
                }}
                sx={{ color: 'inherit' }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>
          </Box>

          {isSyncing && (
            <Box sx={{ width: '100%', bgcolor: 'background.paper' }}>
              <LinearProgress variant="determinate" value={syncProgress} />
              <Box sx={{ p: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <SyncIcon fontSize="small" sx={{ mr: 1, animation: 'spin 2s linear infinite' }} />
                <Typography variant="caption">
                  Syncing... {syncProgress}%
                </Typography>
              </Box>
            </Box>
          )}

          {(totalPendingItems > 0 || totalFailedItems > 0) && !isSyncing && (
            <Box sx={{ p: 1, bgcolor: 'background.paper' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center' }}>
                  <CloudOffIcon fontSize="small" sx={{ mr: 1 }} />
                  {totalPendingItems > 0 && (
                    <Badge badgeContent={totalPendingItems} color="primary" sx={{ mr: 1 }}>
                      <Chip 
                        label="Pending" 
                        size="small" 
                        color="primary" 
                        variant="outlined" 
                        sx={{ mr: 1 }} 
                      />
                    </Badge>
                  )}
                  {totalFailedItems > 0 && (
                    <Badge badgeContent={totalFailedItems} color="error">
                      <Chip 
                        label="Failed" 
                        size="small" 
                        color="error" 
                        variant="outlined" 
                        icon={<WarningIcon fontSize="small" />} 
                      />
                    </Badge>
                  )}
                </Typography>
                {totalFailedItems > 0 && (
                  <Tooltip title="Reset failed items">
                    <IconButton size="small" onClick={handleResetFailed}>
                      <RefreshIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}
              </Box>
            </Box>
          )}

          {networkStatus.isOnline && totalPendingItems === 0 && totalFailedItems === 0 && !isSyncing && (
            <Box sx={{ p: 1, bgcolor: 'background.paper' }}>
              <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center' }}>
                <CloudDoneIcon fontSize="small" sx={{ mr: 1 }} />
                All data synchronized
              </Typography>
            </Box>
          )}

          {/* Expanded details */}
          <Collapse in={isExpanded}>
            <Divider />
            <Box sx={{ p: 1.5, bgcolor: 'background.paper' }}>
              <Typography variant="subtitle2" gutterBottom>
                Connection Details
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <Typography variant="caption" sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Status:</span>
                  <span>{networkStatus.isOnline ? 'Online' : 'Offline'}</span>
                </Typography>
                {networkStatus.connectionType && (
                  <Typography variant="caption" sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Connection Type:</span>
                    <span>{networkStatus.connectionType}</span>
                  </Typography>
                )}
                {networkStatus.connectionQuality !== 'unknown' && (
                  <Typography variant="caption" sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Quality:</span>
                    <span>{networkStatus.connectionQuality}</span>
                  </Typography>
                )}
                {networkStatus.pingLatency && (
                  <Typography variant="caption" sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Latency:</span>
                    <span>{networkStatus.pingLatency}ms</span>
                  </Typography>
                )}
                {networkStatus.lastOnlineChange && (
                  <Typography variant="caption" sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Last Status Change:</span>
                    <span>{formatTimeAgo(networkStatus.lastOnlineChange)}</span>
                  </Typography>
                )}
              </Box>

              {showDetailedStats && (
                <>
                  <Divider sx={{ my: 1 }} />
                  <Typography variant="subtitle2" gutterBottom>
                    Sync Statistics
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                    <Typography variant="caption" sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Total Entities:</span>
                      <span>{syncStats.totalEntities}</span>
                    </Typography>
                    <Typography variant="caption" sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Synced:</span>
                      <span>{syncStats.syncedEntities}</span>
                    </Typography>
                    <Typography variant="caption" sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Pending:</span>
                      <span>{syncStats.pendingEntities}</span>
                    </Typography>
                    <Typography variant="caption" sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Failed:</span>
                      <span>{syncStats.failedEntities}</span>
                    </Typography>
                    {syncStats.lastSuccessfulSync && (
                      <Typography variant="caption" sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Last Successful Sync:</span>
                        <span>{formatTimeAgo(syncStats.lastSuccessfulSync)}</span>
                      </Typography>
                    )}
                  </Box>

                  <Divider sx={{ my: 1 }} />
                  <Typography variant="subtitle2" gutterBottom>
                    Storage Usage
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 0.5 }}>
                    <StorageIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
                    <Box sx={{ width: '100%' }}>
                      <LinearProgress 
                        variant="determinate" 
                        value={syncStats.storageUsage.percentage} 
                        color={syncStats.storageUsage.percentage > 90 ? "error" : 
                              syncStats.storageUsage.percentage > 70 ? "warning" : "primary"}
                      />
                    </Box>
                  </Box>
                  <Typography variant="caption" sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Used:</span>
                    <span>{syncStats.storageUsage.used} MB of {syncStats.storageUsage.total} MB ({syncStats.storageUsage.percentage}%)</span>
                  </Typography>
                </>
              )}

              <Box sx={{ mt: 1.5, display: 'flex', justifyContent: 'space-between' }}>
                <Button
                  size="small"
                  startIcon={<RefreshIcon />}
                  onClick={handleManualSync}
                  disabled={isSyncing || (!networkStatus.isOnline && totalPendingItems === 0)}
                  variant="outlined"
                >
                  Sync Now
                </Button>
                <Button
                  size="small"
                  startIcon={<InfoIcon />}
                  onClick={() => {
                    // Toggle detailed stats
                    // This would typically navigate to a detailed sync status page
                    // For now, we'll just toggle the detailed stats section
                    // You could replace this with navigation to a dedicated page
                  }}
                  variant="text"
                >
                  Details
                </Button>
              </Box>
            </Box>
          </Collapse>
        </Paper>
      )}
    </>
  );
};

export default NetworkStatus;