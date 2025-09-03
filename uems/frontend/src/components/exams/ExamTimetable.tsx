import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Button,
  IconButton,
  TextField,
  InputAdornment,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Grid,
  Divider,
  Skeleton,
  Alert,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  Search as SearchIcon,
  FilterList as FilterListIcon,
  Print as PrintIcon,
  GetApp as DownloadIcon,
  Event as EventIcon,
  Room as RoomIcon,
  AccessTime as TimeIcon,
  CalendarToday as CalendarIcon,
  Share as ShareIcon,
  QrCode as QrCodeIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { format, parseISO } from 'date-fns';
import { useSelector } from 'react-redux';
import { useFetch } from '../../hooks/useFetch';
import { useOfflineData } from '../../hooks/useOfflineData';
import mockDataService from '../../utils/mockDataService';
import { SyncEntityType } from '../../utils/syncService';
import QRCodeGenerator from '../common/QRCodeGenerator';

interface Exam {
  id: number;
  courseCode: string;
  courseTitle: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  invigilators: string[];
}

interface ExamTimetableData {
  academicYear: string;
  semester: string;
  exams: Exam[];
}

interface ExamTimetableProps {
  studentId?: string;
  programId?: string;
  isPersonal?: boolean;
}

/**
 * Component for displaying and managing exam timetables
 */
const ExamTimetable: React.FC<ExamTimetableProps> = ({
  studentId,
  programId,
  isPersonal = false,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterVenue, setFilterVenue] = useState<string>('');
  const [filterDate, setFilterDate] = useState<string>('');
  const [timetableData, setTimetableData] = useState<ExamTimetableData | null>(null);
  const [filteredExams, setFilteredExams] = useState<Exam[]>([]);
  const [isOffline, setIsOffline] = useState<boolean>(!navigator.onLine);
  const [qrDialogOpen, setQrDialogOpen] = useState<boolean>(false);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [shareUrl, setShareUrl] = useState<string>('');
  
  // Get auth state from Redux
  const { token, user } = useSelector((state: any) => state.auth);
  
  // Fetch exam timetable data from API
  const { data, loading: fetchLoading, error, isOffline: dataOffline } = useFetch({
    url: isPersonal 
      ? `/api/exams/timetable/student/${studentId || user?.id}`
      : programId 
        ? `/api/exams/timetable/program/${programId}`
        : '/api/exams/timetable',
    dependencies: [studentId, programId, isPersonal],
    autoFetch: navigator.onLine, // Only fetch if online
  });
  
  // Use offline data hook as backup
  const { 
    data: offlineData, 
    loading: offlineLoading, 
    saveOfflineItem 
  } = useOfflineData<ExamTimetableData>(
    SyncEntityType.EXAM_TIMETABLE,
    async () => {
      // This function is used to fetch data when online
      // It's not used directly here since we're using useFetch
      return Promise.resolve([]);
    },
    {
      key: `exam_timetable_${isPersonal ? `student_${studentId || user?.id}` : programId ? `program_${programId}` : 'all'}`,
      ttl: 7 * 24 * 60 * 60 * 1000, // 7 days
    }
  );
  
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
  
  // Set timetable data
  useEffect(() => {
    if (data && !isOffline) {
      // Use API data when online
      setTimetableData(data);
      
      // Save to offline storage
      saveOfflineItem(data);
    } else if ((isOffline || error) && offlineData) {
      // Use offline data when offline or on error
      setTimetableData(offlineData);
    } else if ((isOffline || error) && !offlineData) {
      // Use mock data when offline and no cached data
      const mockData = mockDataService.getExamTimetable();
      setTimetableData(mockData);
    }
  }, [data, offlineData, isOffline, error, saveOfflineItem]);
  
  // Filter exams based on search and filters
  useEffect(() => {
    if (!timetableData) return;
    
    let filtered = [...timetableData.exams];
    
    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (exam) =>
          exam.courseCode.toLowerCase().includes(term) ||
          exam.courseTitle.toLowerCase().includes(term) ||
          exam.venue.toLowerCase().includes(term)
      );
    }
    
    // Apply venue filter
    if (filterVenue) {
      filtered = filtered.filter((exam) => exam.venue === filterVenue);
    }
    
    // Apply date filter
    if (filterDate) {
      filtered = filtered.filter((exam) => exam.date === filterDate);
    }
    
    // Sort by date and time
    filtered.sort((a, b) => {
      const dateComparison = a.date.localeCompare(b.date);
      if (dateComparison !== 0) return dateComparison;
      return a.startTime.localeCompare(b.startTime);
    });
    
    setFilteredExams(filtered);
  }, [timetableData, searchTerm, filterVenue, filterDate]);
  
  // Get unique venues for filter
  const uniqueVenues = timetableData?.exams
    ? Array.from(new Set(timetableData.exams.map((exam) => exam.venue)))
    : [];
  
  // Get unique dates for filter
  const uniqueDates = timetableData?.exams
    ? Array.from(new Set(timetableData.exams.map((exam) => exam.date)))
    : [];
  
  // Handle print timetable
  const handlePrint = () => {
    window.print();
  };
  
  // Handle download timetable
  const handleDownload = () => {
    if (!timetableData) return;
    
    // Create CSV content
    const headers = ['Course Code', 'Course Title', 'Date', 'Time', 'Venue', 'Invigilators'];
    const rows = filteredExams.map((exam) => [
      exam.courseCode,
      exam.courseTitle,
      format(parseISO(exam.date), 'dd/MM/yyyy'),
      `${exam.startTime} - ${exam.endTime}`,
      exam.venue,
      exam.invigilators.join(', ')
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');
    
    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `exam_timetable_${timetableData.academicYear}_${timetableData.semester}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  // Handle share exam
  const handleShareExam = (exam: Exam) => {
    setSelectedExam(exam);
    
    // Create share URL
    const baseUrl = window.location.origin;
    const shareUrl = `${baseUrl}/exams/view/${exam.id}`;
    setShareUrl(shareUrl);
    
    setQrDialogOpen(true);
  };
  
  // Format date
  const formatDate = (dateString: string) => {
    try {
      return format(parseISO(dateString), 'EEEE, MMMM d, yyyy');
    } catch (error) {
      return dateString;
    }
  };
  
  // Show loading state
  if ((fetchLoading || offlineLoading) && !timetableData) {
    return (
      <Box sx={{ flexGrow: 1 }}>
        <Paper sx={{ p: 3, mb: 3 }}>
          <Skeleton variant="text" width="50%" height={40} animation="wave" />
          <Skeleton variant="text" width="30%" height={24} animation="wave" />
        </Paper>
        
        <Paper sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={12} md={4}>
              <Skeleton variant="rectangular" height={56} animation="wave" />
            </Grid>
            <Grid item xs={12} md={3}>
              <Skeleton variant="rectangular" height={56} animation="wave" />
            </Grid>
            <Grid item xs={12} md={3}>
              <Skeleton variant="rectangular" height={56} animation="wave" />
            </Grid>
            <Grid item xs={12} md={2}>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Skeleton variant="circular" width={40} height={40} animation="wave" />
                <Skeleton variant="circular" width={40} height={40} animation="wave" />
              </Box>
            </Grid>
          </Grid>
          
          <Skeleton variant="rectangular" height={400} animation="wave" />
        </Paper>
      </Box>
    );
  }
  
  // Show error state
  if (error && !timetableData) {
    return (
      <Alert severity="error" sx={{ mb: 3 }}>
        Failed to load exam timetable. Please try again later.
      </Alert>
    );
  }
  
  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Offline Alert */}
      {isOffline && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          You are currently offline. Showing cached exam timetable data.
        </Alert>
      )}
      
      {/* Header */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h4" gutterBottom>
          {isPersonal ? 'My Exam Timetable' : 'Examination Timetable'}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {timetableData?.academicYear} - {timetableData?.semester} Semester
        </Typography>
      </Paper>
      
      {/* Filters and Actions */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center" sx={{ mb: 2 }}>
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              label="Search"
              variant="outlined"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
              placeholder="Search by course code, title or venue"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth variant="outlined">
              <InputLabel id="venue-filter-label">Venue</InputLabel>
              <Select
                labelId="venue-filter-label"
                value={filterVenue}
                onChange={(e) => setFilterVenue(e.target.value as string)}
                label="Venue"
                startAdornment={
                  <InputAdornment position="start">
                    <RoomIcon />
                  </InputAdornment>
                }
              >
                <MenuItem value="">All Venues</MenuItem>
                {uniqueVenues.map((venue) => (
                  <MenuItem key={venue} value={venue}>
                    {venue}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth variant="outlined">
              <InputLabel id="date-filter-label">Date</InputLabel>
              <Select
                labelId="date-filter-label"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value as string)}
                label="Date"
                startAdornment={
                  <InputAdornment position="start">
                    <CalendarIcon />
                  </InputAdornment>
                }
              >
                <MenuItem value="">All Dates</MenuItem>
                {uniqueDates.map((date) => (
                  <MenuItem key={date} value={date}>
                    {formatDate(date)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={2}>
            <Box sx={{ display: 'flex', gap: 1, justifyContent: { xs: 'flex-start', md: 'flex-end' } }}>
              <Tooltip title="Print Timetable">
                <IconButton onClick={handlePrint} color="primary">
                  <PrintIcon />
                </IconButton>
              </Tooltip>
              <Tooltip title="Download CSV">
                <IconButton onClick={handleDownload} color="primary">
                  <DownloadIcon />
                </IconButton>
              </Tooltip>
            </Box>
          </Grid>
        </Grid>
        
        {/* Results summary */}
        <Box sx={{ mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            Showing {filteredExams.length} of {timetableData?.exams.length || 0} exams
          </Typography>
          {(searchTerm || filterVenue || filterDate) && (
            <Button 
              size="small" 
              startIcon={<FilterListIcon />}
              onClick={() => {
                setSearchTerm('');
                setFilterVenue('');
                setFilterDate('');
              }}
            >
              Clear Filters
            </Button>
          )}
        </Box>
        
        <Divider sx={{ mb: 2 }} />
        
        {/* Timetable */}
        {filteredExams.length > 0 ? (
          <TableContainer component={Paper} variant="outlined">
            <Table sx={{ minWidth: 650 }} aria-label="exam timetable">
              <TableHead>
                <TableRow sx={{ bgcolor: 'primary.main' }}>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Course</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Date</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Time</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Venue</TableCell>
                  {!isMobile && (
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Invigilators</TableCell>
                  )}
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredExams.map((exam) => (
                  <TableRow key={exam.id} hover>
                    <TableCell>
                      <Typography variant="subtitle2">{exam.courseCode}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {exam.courseTitle}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <CalendarIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
                        <Typography variant="body2">{formatDate(exam.date)}</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <TimeIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
                        <Typography variant="body2">
                          {exam.startTime} - {exam.endTime}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip
                        icon={<RoomIcon />}
                        label={exam.venue}
                        size="small"
                        color="primary"
                        variant="outlined"
                      />
                    </TableCell>
                    {!isMobile && (
                      <TableCell>
                        {exam.invigilators.map((invigilator, index) => (
                          <Typography key={index} variant="body2">
                            {invigilator}
                          </Typography>
                        ))}
                      </TableCell>
                    )}
                    <TableCell>
                      <Tooltip title="Share Exam Details">
                        <IconButton size="small" onClick={() => handleShareExam(exam)}>
                          <ShareIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <EventIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" gutterBottom>
              No Exams Found
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {searchTerm || filterVenue || filterDate
                ? 'Try adjusting your search or filters'
                : 'There are no exams scheduled at this time'}
            </Typography>
          </Box>
        )}
      </Paper>
      
      {/* QR Code Dialog */}
      <Dialog open={qrDialogOpen} onClose={() => setQrDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Share Exam Details
          <IconButton
            aria-label="close"
            onClick={() => setQrDialogOpen(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {selectedExam && (
            <Box sx={{ textAlign: 'center', py: 2 }}>
              <Typography variant="h6" gutterBottom>
                {selectedExam.courseCode}: {selectedExam.courseTitle}
              </Typography>
              <Typography variant="body1" gutterBottom>
                {formatDate(selectedExam.date)}
              </Typography>
              <Typography variant="body1" gutterBottom>
                {selectedExam.startTime} - {selectedExam.endTime}
              </Typography>
              <Typography variant="body1" gutterBottom>
                Venue: {selectedExam.venue}
              </Typography>
              
              <Box sx={{ my: 3, display: 'flex', justifyContent: 'center' }}>
                <QRCodeGenerator value={shareUrl} size={200} />
              </Box>
              
              <TextField
                fullWidth
                value={shareUrl}
                variant="outlined"
                InputProps={{
                  readOnly: true,
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => {
                          navigator.clipboard.writeText(shareUrl);
                          // Show toast or notification
                        }}
                      >
                        <Tooltip title="Copy Link">
                          <ContentCopyIcon />
                        </Tooltip>
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                sx={{ mb: 2 }}
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setQrDialogOpen(false)}>Close</Button>
          {navigator.share && (
            <Button
              variant="contained"
              startIcon={<ShareIcon />}
              onClick={() => {
                if (selectedExam) {
                  navigator.share({
                    title: `Exam: ${selectedExam.courseCode}`,
                    text: `Exam details for ${selectedExam.courseCode}: ${selectedExam.courseTitle}`,
                    url: shareUrl,
                  });
                }
              }}
            >
              Share
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
};

// Import ContentCopyIcon
import ContentCopyIcon from '@mui/icons-material/ContentCopy';

export default ExamTimetable;