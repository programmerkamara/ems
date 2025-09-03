import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  SelectChangeEvent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  Check as CheckIcon,
  Close as CloseIcon,
  Edit as EditIcon,
  Save as SaveIcon,
  CalendarToday as CalendarIcon,
  Person as PersonIcon,
  School as SchoolIcon,
  Warning as WarningIcon,
  CloudUpload as CloudUploadIcon,
  CloudOff as CloudOffIcon,
} from '@mui/icons-material';
import { useOfflineForm } from '../../hooks/useOfflineForm';

interface Student {
  id: string | number;
  student_id: string;
  name: string;
  profile_picture?: string;
}

interface AttendanceRecord {
  id?: string | number;
  student_id: string | number;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  comments?: string;
}

interface AttendanceTrackerProps {
  courseId: string | number;
  courseTitle: string;
  courseCode: string;
  students: Student[];
  existingRecords?: AttendanceRecord[];
  onSubmit: (records: AttendanceRecord[]) => Promise<void>;
  readOnly?: boolean;
  loading?: boolean;
  error?: string | null;
}

/**
 * Component for tracking student attendance
 */
const AttendanceTracker: React.FC<AttendanceTrackerProps> = ({
  courseId,
  courseTitle,
  courseCode,
  students,
  existingRecords = [],
  onSubmit,
  readOnly = false,
  loading: externalLoading = false,
  error: externalError = null,
}) => {
  const theme = useTheme();
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [records, setRecords] = useState<Record<string, AttendanceRecord>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [editingComments, setEditingComments] = useState<Record<string, boolean>>({});
  const [isOffline, setIsOffline] = useState<boolean>(!navigator.onLine);

  const { submit, loading: submitLoading, error: submitError } = useOfflineForm<AttendanceRecord[]>({
    endpoint: `/api/attendance/${courseId}`,
    method: 'post',
    onSuccess: () => {
      // Reset form after successful submission
      resetForm();
    },
  });

  // Initialize records from existing data
  useEffect(() => {
    if (existingRecords && existingRecords.length > 0) {
      const initialRecords: Record<string, AttendanceRecord> = {};
      const initialComments: Record<string, string> = {};
      
      existingRecords.forEach((record) => {
        const studentId = record.student_id.toString();
        initialRecords[studentId] = record;
        initialComments[studentId] = record.comments || '';
      });
      
      setRecords(initialRecords);
      setComments(initialComments);
    } else {
      // Initialize empty records for all students
      resetForm();
    }
  }, [existingRecords, students]);

  // Update online status
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Reset form
  const resetForm = () => {
    const initialRecords: Record<string, AttendanceRecord> = {};
    const initialComments: Record<string, string> = {};
    const initialEditingComments: Record<string, boolean> = {};
    
    students.forEach((student) => {
      const studentId = student.student_id.toString();
      initialRecords[studentId] = {
        student_id: student.student_id,
        date,
        status: 'present',
      };
      initialComments[studentId] = '';
      initialEditingComments[studentId] = false;
    });
    
    setRecords(initialRecords);
    setComments(initialComments);
    setEditingComments(initialEditingComments);
  };

  // Handle date change
  const handleDateChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setDate(event.target.value);
    
    // Update date in all records
    const updatedRecords = { ...records };
    Object.keys(updatedRecords).forEach((studentId) => {
      updatedRecords[studentId] = {
        ...updatedRecords[studentId],
        date: event.target.value,
      };
    });
    
    setRecords(updatedRecords);
  };

  // Handle status change
  const handleStatusChange = (studentId: string, status: 'present' | 'absent' | 'late' | 'excused') => {
    setRecords((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status,
      },
    }));
  };

  // Handle comment change
  const handleCommentChange = (studentId: string, comment: string) => {
    setComments((prev) => ({
      ...prev,
      [studentId]: comment,
    }));
  };

  // Toggle comment editing
  const toggleCommentEditing = (studentId: string) => {
    setEditingComments((prev) => ({
      ...prev,
      [studentId]: !prev[studentId],
    }));
    
    // If we're saving the comment, update the record
    if (editingComments[studentId]) {
      setRecords((prev) => ({
        ...prev,
        [studentId]: {
          ...prev[studentId],
          comments: comments[studentId],
        },
      }));
    }
  };

  // Handle form submission
  const handleSubmit = async () => {
    // Convert records object to array
    const recordsArray = Object.values(records).map((record) => ({
      ...record,
      comments: comments[record.student_id.toString()],
    }));
    
    try {
      await onSubmit(recordsArray);
    } catch (error) {
      console.error('Failed to submit attendance records:', error);
    }
  };

  // Get status chip color
  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'present':
        return theme.palette.success.main;
      case 'absent':
        return theme.palette.error.main;
      case 'late':
        return theme.palette.warning.main;
      case 'excused':
        return theme.palette.info.main;
      default:
        return theme.palette.grey[500];
    }
  };

  // Get status label
  const getStatusLabel = (status: string): string => {
    switch (status) {
      case 'present':
        return 'Present';
      case 'absent':
        return 'Absent';
      case 'late':
        return 'Late';
      case 'excused':
        return 'Excused';
      default:
        return status;
    }
  };

  // Loading state
  const isLoading = externalLoading || submitLoading;
  
  // Error state
  const errorMessage = externalError || submitError?.message || null;

  return (
    <Paper elevation={3} sx={{ p: 3 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" gutterBottom>
          Attendance Tracker
        </Typography>
        <Typography variant="subtitle1" color="textSecondary">
          {courseCode} - {courseTitle}
        </Typography>
      </Box>

      <Divider sx={{ mb: 3 }} />

      {/* Date Selection */}
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardHeader 
          title="Attendance Date" 
          avatar={<CalendarIcon />}
          action={
            isOffline && (
              <Tooltip title="You are offline. Changes will be saved locally and synced when you reconnect.">
                <CloudOffIcon color="warning" />
              </Tooltip>
            )
          }
        />
        <Divider />
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <TextField
                type="date"
                label="Date"
                value={date}
                onChange={handleDateChange}
                fullWidth
                InputLabelProps={{ shrink: true }}
                disabled={readOnly || isLoading}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <Typography variant="body2" color="textSecondary">
                Total Students: {students.length}
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Attendance Table */}
      <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Student</TableCell>
              <TableCell align="center">Status</TableCell>
              <TableCell>Comments</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {students.map((student) => {
              const studentId = student.student_id.toString();
              const record = records[studentId] || {
                student_id: student.student_id,
                date,
                status: 'present',
              };
              const comment = comments[studentId] || '';
              const isEditingComment = editingComments[studentId] || false;

              return (
                <TableRow key={studentId}>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      {student.profile_picture ? (
                        <Box
                          component="img"
                          src={student.profile_picture}
                          alt={student.name}
                          sx={{
                            width: 32,
                            height: 32,
                            borderRadius: '50%',
                            mr: 1,
                          }}
                        />
                      ) : (
                        <PersonIcon sx={{ mr: 1 }} />
                      )}
                      <Box>
                        <Typography variant="body2">{student.name}</Typography>
                        <Typography variant="caption" color="textSecondary">
                          {student.student_id}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell align="center">
                    {readOnly ? (
                      <Chip
                        label={getStatusLabel(record.status)}
                        size="small"
                        sx={{
                          bgcolor: getStatusColor(record.status),
                          color: '#fff',
                        }}
                      />
                    ) : (
                      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                        <Tooltip title="Present">
                          <IconButton
                            color={record.status === 'present' ? 'success' : 'default'}
                            onClick={() => handleStatusChange(studentId, 'present')}
                            disabled={isLoading}
                            size="small"
                          >
                            <CheckIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Absent">
                          <IconButton
                            color={record.status === 'absent' ? 'error' : 'default'}
                            onClick={() => handleStatusChange(studentId, 'absent')}
                            disabled={isLoading}
                            size="small"
                          >
                            <CloseIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Late">
                          <IconButton
                            color={record.status === 'late' ? 'warning' : 'default'}
                            onClick={() => handleStatusChange(studentId, 'late')}
                            disabled={isLoading}
                            size="small"
                          >
                            <WarningIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Excused">
                          <IconButton
                            color={record.status === 'excused' ? 'info' : 'default'}
                            onClick={() => handleStatusChange(studentId, 'excused')}
                            disabled={isLoading}
                            size="small"
                          >
                            <SchoolIcon />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    )}
                  </TableCell>
                  <TableCell>
                    {readOnly ? (
                      <Typography variant="body2">{record.comments}</Typography>
                    ) : (
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        {isEditingComment ? (
                          <TextField
                            value={comment}
                            onChange={(e) => handleCommentChange(studentId, e.target.value)}
                            placeholder="Add comments"
                            size="small"
                            fullWidth
                            multiline
                            maxRows={2}
                            disabled={isLoading}
                          />
                        ) : (
                          <Typography
                            variant="body2"
                            sx={{
                              minHeight: 24,
                              flex: 1,
                              color: comment ? 'text.primary' : 'text.secondary',
                              fontStyle: comment ? 'normal' : 'italic',
                            }}
                          >
                            {comment || 'No comments'}
                          </Typography>
                        )}
                        <IconButton
                          size="small"
                          onClick={() => toggleCommentEditing(studentId)}
                          disabled={isLoading}
                        >
                          {isEditingComment ? <SaveIcon /> : <EditIcon />}
                        </IconButton>
                      </Box>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {errorMessage && (
        <Box sx={{ mb: 3 }}>
          <Typography color="error">{errorMessage}</Typography>
        </Box>
      )}

      {!readOnly && (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            variant="contained"
            color="primary"
            startIcon={isOffline ? <CloudOffIcon /> : <CloudUploadIcon />}
            onClick={handleSubmit}
            disabled={isLoading}
          >
            {isLoading ? 'Submitting...' : isOffline ? 'Save Offline' : 'Submit Attendance'}
          </Button>
        </Box>
      )}
    </Paper>
  );
};

export default AttendanceTracker;