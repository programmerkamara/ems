import React, { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Divider,
  FormControl,
  FormControlLabel,
  FormGroup,
  FormHelperText,
  Grid,
  IconButton,
  InputAdornment,
  Paper,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
  useTheme,
  Alert,
  AlertTitle,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
} from '@mui/material';
import {
  Save as SaveIcon,
  Refresh as RefreshIcon,
  Settings as SettingsIcon,
  Security as SecurityIcon,
  Notifications as NotificationsIcon,
  Email as EmailIcon,
  Storage as StorageIcon,
  CloudUpload as CloudUploadIcon,
  CloudDownload as CloudDownloadIcon,
  Delete as DeleteIcon,
  Backup as BackupIcon,
  Restore as RestoreIcon,
  Lock as LockIcon,
  LockOpen as LockOpenIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
} from '@mui/icons-material';

interface SystemSettingsProps {
  settings: {
    general: {
      systemName: string;
      academicYear: string;
      currentSemester: string;
      gradeSubmissionDeadline: string;
      gradeValidationDeadline: string;
      gradeApprovalDeadline: string;
      resultPublicationDate: string;
      allowLateSubmission: boolean;
      requireTwoFactorAuth: boolean;
      maintenanceMode: boolean;
    };
    security: {
      passwordExpiryDays: number;
      loginAttempts: number;
      sessionTimeout: number;
      enforceStrongPasswords: boolean;
      enableAuditLogging: boolean;
      ipRestriction: boolean;
      allowedIPs: string;
    };
    notifications: {
      emailNotifications: boolean;
      smsNotifications: boolean;
      pushNotifications: boolean;
      reminderDays: number;
      notifyStudents: boolean;
      notifyLecturers: boolean;
      notifyAdmins: boolean;
    };
    backup: {
      autoBackup: boolean;
      backupFrequency: number;
      backupRetention: number;
      backupLocation: string;
      lastBackupDate: string;
      encryptBackups: boolean;
    };
  };
  onSaveSettings: (settings: any) => Promise<void>;
  onBackupSystem: () => Promise<void>;
  onRestoreSystem: (file: File) => Promise<void>;
  onClearCache: () => Promise<void>;
  onResetSystem: () => Promise<void>;
  loading?: boolean;
  error?: string | null;
  success?: string | null;
}

/**
 * Component for managing system settings by administrators
 */
const SystemSettings: React.FC<SystemSettingsProps> = ({
  settings,
  onSaveSettings,
  onBackupSystem,
  onRestoreSystem,
  onClearCache,
  onResetSystem,
  loading = false,
  error = null,
  success = null,
}) => {
  const theme = useTheme();
  const [tabValue, setTabValue] = useState<number>(0);
  const [updatedSettings, setUpdatedSettings] = useState({ ...settings });
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [backupDialogOpen, setBackupDialogOpen] = useState<boolean>(false);
  const [restoreDialogOpen, setRestoreDialogOpen] = useState<boolean>(false);
  const [resetDialogOpen, setResetDialogOpen] = useState<boolean>(false);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [confirmReset, setConfirmReset] = useState<string>('');

  // Handle tab change
  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  // Handle settings change
  const handleSettingChange = (section: string, field: string, value: any) => {
    setUpdatedSettings((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
  };

  // Handle save settings
  const handleSaveSettings = async () => {
    await onSaveSettings(updatedSettings);
  };

  // Handle backup system
  const handleBackupSystem = async () => {
    await onBackupSystem();
    setBackupDialogOpen(false);
  };

  // Handle restore system
  const handleRestoreSystem = async () => {
    if (restoreFile) {
      await onRestoreSystem(restoreFile);
      setRestoreDialogOpen(false);
      setRestoreFile(null);
    }
  };

  // Handle reset system
  const handleResetSystem = async () => {
    if (confirmReset === 'RESET') {
      await onResetSystem();
      setResetDialogOpen(false);
      setConfirmReset('');
    }
  };

  // Handle file selection
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      setRestoreFile(event.target.files[0]);
    }
  };

  return (
    <Paper elevation={3} sx={{ p: 3 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" gutterBottom>
          System Settings
        </Typography>
        <Typography variant="subtitle1" color="textSecondary">
          Configure and manage system settings
        </Typography>
      </Box>

      <Divider sx={{ mb: 3 }} />

      {/* Success/Error Messages */}
      {success && (
        <Alert severity="success" sx={{ mb: 3 }}>
          <AlertTitle>Success</AlertTitle>
          {success}
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          <AlertTitle>Error</AlertTitle>
          {error}
        </Alert>
      )}

      {/* Settings Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={tabValue} onChange={handleTabChange} aria-label="settings tabs">
          <Tab icon={<SettingsIcon />} label="General" id="tab-0" />
          <Tab icon={<SecurityIcon />} label="Security" id="tab-1" />
          <Tab icon={<NotificationsIcon />} label="Notifications" id="tab-2" />
          <Tab icon={<BackupIcon />} label="Backup & Restore" id="tab-3" />
        </Tabs>
      </Box>

      {/* General Settings */}
      {tabValue === 0 && (
        <Card variant="outlined" sx={{ mb: 3 }}>
          <CardHeader title="General Settings" />
          <Divider />
          <CardContent>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="System Name"
                  value={updatedSettings.general.systemName}
                  onChange={(e) => handleSettingChange('general', 'systemName', e.target.value)}
                  margin="normal"
                  disabled={loading}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Current Academic Year"
                  value={updatedSettings.general.academicYear}
                  onChange={(e) => handleSettingChange('general', 'academicYear', e.target.value)}
                  margin="normal"
                  disabled={loading}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Current Semester"
                  value={updatedSettings.general.currentSemester}
                  onChange={(e) => handleSettingChange('general', 'currentSemester', e.target.value)}
                  margin="normal"
                  disabled={loading}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Grade Submission Deadline"
                  type="date"
                  value={updatedSettings.general.gradeSubmissionDeadline}
                  onChange={(e) => handleSettingChange('general', 'gradeSubmissionDeadline', e.target.value)}
                  margin="normal"
                  InputLabelProps={{ shrink: true }}
                  disabled={loading}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Grade Validation Deadline"
                  type="date"
                  value={updatedSettings.general.gradeValidationDeadline}
                  onChange={(e) => handleSettingChange('general', 'gradeValidationDeadline', e.target.value)}
                  margin="normal"
                  InputLabelProps={{ shrink: true }}
                  disabled={loading}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Grade Approval Deadline"
                  type="date"
                  value={updatedSettings.general.gradeApprovalDeadline}
                  onChange={(e) => handleSettingChange('general', 'gradeApprovalDeadline', e.target.value)}
                  margin="normal"
                  InputLabelProps={{ shrink: true }}
                  disabled={loading}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Result Publication Date"
                  type="date"
                  value={updatedSettings.general.resultPublicationDate}
                  onChange={(e) => handleSettingChange('general', 'resultPublicationDate', e.target.value)}
                  margin="normal"
                  InputLabelProps={{ shrink: true }}
                  disabled={loading}
                />
              </Grid>
              <Grid item xs={12}>
                <FormGroup>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={updatedSettings.general.allowLateSubmission}
                        onChange={(e) => handleSettingChange('general', 'allowLateSubmission', e.target.checked)}
                        disabled={loading}
                      />
                    }
                    label="Allow Late Submission"
                  />
                  <FormHelperText>
                    Allow lecturers to submit grades after the deadline
                  </FormHelperText>
                </FormGroup>
              </Grid>
              <Grid item xs={12}>
                <FormGroup>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={updatedSettings.general.requireTwoFactorAuth}
                        onChange={(e) => handleSettingChange('general', 'requireTwoFactorAuth', e.target.checked)}
                        disabled={loading}
                      />
                    }
                    label="Require Two-Factor Authentication"
                  />
                  <FormHelperText>
                    Require two-factor authentication for all users
                  </FormHelperText>
                </FormGroup>
              </Grid>
              <Grid item xs={12}>
                <FormGroup>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={updatedSettings.general.maintenanceMode}
                        onChange={(e) => handleSettingChange('general', 'maintenanceMode', e.target.checked)}
                        disabled={loading}
                      />
                    }
                    label="Maintenance Mode"
                  />
                  <FormHelperText>
                    Put the system in maintenance mode (only administrators can access)
                  </FormHelperText>
                </FormGroup>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Security Settings */}
      {tabValue === 1 && (
        <Card variant="outlined" sx={{ mb: 3 }}>
          <CardHeader title="Security Settings" />
          <Divider />
          <CardContent>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Password Expiry (Days)"
                  type="number"
                  value={updatedSettings.security.passwordExpiryDays}
                  onChange={(e) => handleSettingChange('security', 'passwordExpiryDays', parseInt(e.target.value))}
                  margin="normal"
                  disabled={loading}
                  InputProps={{ inputProps: { min: 0 } }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Max Login Attempts"
                  type="number"
                  value={updatedSettings.security.loginAttempts}
                  onChange={(e) => handleSettingChange('security', 'loginAttempts', parseInt(e.target.value))}
                  margin="normal"
                  disabled={loading}
                  InputProps={{ inputProps: { min: 1 } }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Session Timeout (Minutes)"
                  type="number"
                  value={updatedSettings.security.sessionTimeout}
                  onChange={(e) => handleSettingChange('security', 'sessionTimeout', parseInt(e.target.value))}
                  margin="normal"
                  disabled={loading}
                  InputProps={{ inputProps: { min: 1 } }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Allowed IPs (comma separated)"
                  value={updatedSettings.security.allowedIPs}
                  onChange={(e) => handleSettingChange('security', 'allowedIPs', e.target.value)}
                  margin="normal"
                  disabled={loading || !updatedSettings.security.ipRestriction}
                  helperText="Leave empty to allow all IPs"
                />
              </Grid>
              <Grid item xs={12}>
                <FormGroup>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={updatedSettings.security.enforceStrongPasswords}
                        onChange={(e) => handleSettingChange('security', 'enforceStrongPasswords', e.target.checked)}
                        disabled={loading}
                      />
                    }
                    label="Enforce Strong Passwords"
                  />
                  <FormHelperText>
                    Require passwords to contain uppercase, lowercase, numbers, and special characters
                  </FormHelperText>
                </FormGroup>
              </Grid>
              <Grid item xs={12}>
                <FormGroup>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={updatedSettings.security.enableAuditLogging}
                        onChange={(e) => handleSettingChange('security', 'enableAuditLogging', e.target.checked)}
                        disabled={loading}
                      />
                    }
                    label="Enable Audit Logging"
                  />
                  <FormHelperText>
                    Log all user actions for security and accountability
                  </FormHelperText>
                </FormGroup>
              </Grid>
              <Grid item xs={12}>
                <FormGroup>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={updatedSettings.security.ipRestriction}
                        onChange={(e) => handleSettingChange('security', 'ipRestriction', e.target.checked)}
                        disabled={loading}
                      />
                    }
                    label="IP Restriction"
                  />
                  <FormHelperText>
                    Restrict access to specific IP addresses
                  </FormHelperText>
                </FormGroup>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Notification Settings */}
      {tabValue === 2 && (
        <Card variant="outlined" sx={{ mb: 3 }}>
          <CardHeader title="Notification Settings" />
          <Divider />
          <CardContent>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Reminder Days Before Deadline"
                  type="number"
                  value={updatedSettings.notifications.reminderDays}
                  onChange={(e) => handleSettingChange('notifications', 'reminderDays', parseInt(e.target.value))}
                  margin="normal"
                  disabled={loading}
                  InputProps={{ inputProps: { min: 0 } }}
                />
              </Grid>
              <Grid item xs={12}>
                <FormGroup>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={updatedSettings.notifications.emailNotifications}
                        onChange={(e) => handleSettingChange('notifications', 'emailNotifications', e.target.checked)}
                        disabled={loading}
                      />
                    }
                    label="Email Notifications"
                  />
                  <FormHelperText>
                    Send notifications via email
                  </FormHelperText>
                </FormGroup>
              </Grid>
              <Grid item xs={12}>
                <FormGroup>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={updatedSettings.notifications.smsNotifications}
                        onChange={(e) => handleSettingChange('notifications', 'smsNotifications', e.target.checked)}
                        disabled={loading}
                      />
                    }
                    label="SMS Notifications"
                  />
                  <FormHelperText>
                    Send notifications via SMS
                  </FormHelperText>
                </FormGroup>
              </Grid>
              <Grid item xs={12}>
                <FormGroup>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={updatedSettings.notifications.pushNotifications}
                        onChange={(e) => handleSettingChange('notifications', 'pushNotifications', e.target.checked)}
                        disabled={loading}
                      />
                    }
                    label="Push Notifications"
                  />
                  <FormHelperText>
                    Send push notifications to mobile devices
                  </FormHelperText>
                </FormGroup>
              </Grid>
              <Grid item xs={12}>
                <Typography variant="subtitle1" gutterBottom>
                  Notify User Groups
                </Typography>
                <FormGroup>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={updatedSettings.notifications.notifyStudents}
                        onChange={(e) => handleSettingChange('notifications', 'notifyStudents', e.target.checked)}
                        disabled={loading}
                      />
                    }
                    label="Students"
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={updatedSettings.notifications.notifyLecturers}
                        onChange={(e) => handleSettingChange('notifications', 'notifyLecturers', e.target.checked)}
                        disabled={loading}
                      />
                    }
                    label="Lecturers"
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={updatedSettings.notifications.notifyAdmins}
                        onChange={(e) => handleSettingChange('notifications', 'notifyAdmins', e.target.checked)}
                        disabled={loading}
                      />
                    }
                    label="Administrators"
                  />
                </FormGroup>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Backup & Restore Settings */}
      {tabValue === 3 && (
        <Card variant="outlined" sx={{ mb: 3 }}>
          <CardHeader title="Backup & Restore Settings" />
          <Divider />
          <CardContent>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Backup Frequency (Days)"
                  type="number"
                  value={updatedSettings.backup.backupFrequency}
                  onChange={(e) => handleSettingChange('backup', 'backupFrequency', parseInt(e.target.value))}
                  margin="normal"
                  disabled={loading || !updatedSettings.backup.autoBackup}
                  InputProps={{ inputProps: { min: 1 } }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Backup Retention (Days)"
                  type="number"
                  value={updatedSettings.backup.backupRetention}
                  onChange={(e) => handleSettingChange('backup', 'backupRetention', parseInt(e.target.value))}
                  margin="normal"
                  disabled={loading || !updatedSettings.backup.autoBackup}
                  InputProps={{ inputProps: { min: 1 } }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Backup Location"
                  value={updatedSettings.backup.backupLocation}
                  onChange={(e) => handleSettingChange('backup', 'backupLocation', e.target.value)}
                  margin="normal"
                  disabled={loading || !updatedSettings.backup.autoBackup}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Last Backup Date"
                  value={updatedSettings.backup.lastBackupDate}
                  margin="normal"
                  disabled={true}
                  InputProps={{
                    readOnly: true,
                  }}
                />
              </Grid>
              <Grid item xs={12}>
                <FormGroup>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={updatedSettings.backup.autoBackup}
                        onChange={(e) => handleSettingChange('backup', 'autoBackup', e.target.checked)}
                        disabled={loading}
                      />
                    }
                    label="Automatic Backup"
                  />
                  <FormHelperText>
                    Automatically backup the system on a regular schedule
                  </FormHelperText>
                </FormGroup>
              </Grid>
              <Grid item xs={12}>
                <FormGroup>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={updatedSettings.backup.encryptBackups}
                        onChange={(e) => handleSettingChange('backup', 'encryptBackups', e.target.checked)}
                        disabled={loading}
                      />
                    }
                    label="Encrypt Backups"
                  />
                  <FormHelperText>
                    Encrypt backup files for additional security
                  </FormHelperText>
                </FormGroup>
              </Grid>
              <Grid item xs={12}>
                <Divider sx={{ my: 2 }} />
                <Typography variant="subtitle1" gutterBottom>
                  Backup & Restore Actions
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: 2 }}>
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={<CloudDownloadIcon />}
                    onClick={() => setBackupDialogOpen(true)}
                    disabled={loading}
                  >
                    Backup Now
                  </Button>
                  <Button
                    variant="contained"
                    color="secondary"
                    startIcon={<CloudUploadIcon />}
                    onClick={() => setRestoreDialogOpen(true)}
                    disabled={loading}
                  >
                    Restore from Backup
                  </Button>
                  <Button
                    variant="outlined"
                    color="primary"
                    startIcon={<RefreshIcon />}
                    onClick={onClearCache}
                    disabled={loading}
                  >
                    Clear Cache
                  </Button>
                  <Button
                    variant="outlined"
                    color="error"
                    startIcon={<DeleteIcon />}
                    onClick={() => setResetDialogOpen(true)}
                    disabled={loading}
                  >
                    Reset System
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Save Button */}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button
          variant="contained"
          color="primary"
          startIcon={<SaveIcon />}
          onClick={handleSaveSettings}
          disabled={loading}
        >
          Save Settings
        </Button>
      </Box>

      {/* Backup Dialog */}
      <Dialog
        open={backupDialogOpen}
        onClose={() => setBackupDialogOpen(false)}
        aria-labelledby="backup-dialog-title"
      >
        <DialogTitle id="backup-dialog-title">Backup System</DialogTitle>
        <DialogContent>
          <DialogContentText>
            This will create a backup of the entire system, including all data, settings, and files.
            The backup process may take several minutes to complete.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBackupDialogOpen(false)} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleBackupSystem}
            color="primary"
            variant="contained"
            disabled={loading}
            startIcon={<BackupIcon />}
          >
            Backup Now
          </Button>
        </DialogActions>
      </Dialog>

      {/* Restore Dialog */}
      <Dialog
        open={restoreDialogOpen}
        onClose={() => setRestoreDialogOpen(false)}
        aria-labelledby="restore-dialog-title"
      >
        <DialogTitle id="restore-dialog-title">Restore System</DialogTitle>
        <DialogContent>
          <DialogContentText>
            This will restore the system from a backup file. All current data will be replaced with the data from the backup.
            This action cannot be undone.
          </DialogContentText>
          <Box sx={{ mt: 2 }}>
            <Button
              variant="outlined"
              component="label"
              startIcon={<CloudUploadIcon />}
              fullWidth
            >
              Select Backup File
              <input
                type="file"
                hidden
                accept=".zip,.bak"
                onChange={handleFileChange}
              />
            </Button>
            {restoreFile && (
              <Typography variant="body2" sx={{ mt: 1 }}>
                Selected file: {restoreFile.name}
              </Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRestoreDialogOpen(false)} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleRestoreSystem}
            color="secondary"
            variant="contained"
            disabled={loading || !restoreFile}
            startIcon={<RestoreIcon />}
          >
            Restore System
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reset Dialog */}
      <Dialog
        open={resetDialogOpen}
        onClose={() => setResetDialogOpen(false)}
        aria-labelledby="reset-dialog-title"
      >
        <DialogTitle id="reset-dialog-title">Reset System</DialogTitle>
        <DialogContent>
          <DialogContentText>
            This will reset the system to its default state. All data, settings, and files will be permanently deleted.
            This action cannot be undone.
          </DialogContentText>
          <Alert severity="error" sx={{ mt: 2 }}>
            <AlertTitle>Warning</AlertTitle>
            This is an irreversible action. All data will be permanently deleted.
          </Alert>
          <TextField
            autoFocus
            margin="dense"
            label="Type RESET to confirm"
            fullWidth
            value={confirmReset}
            onChange={(e) => setConfirmReset(e.target.value)}
            error={confirmReset !== '' && confirmReset !== 'RESET'}
            helperText={confirmReset !== '' && confirmReset !== 'RESET' ? 'Please type RESET to confirm' : ''}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setResetDialogOpen(false)} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleResetSystem}
            color="error"
            variant="contained"
            disabled={loading || confirmReset !== 'RESET'}
            startIcon={<DeleteIcon />}
          >
            Reset System
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default SystemSettings;