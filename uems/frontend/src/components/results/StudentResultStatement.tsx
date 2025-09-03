import React, { useState, useEffect, useRef } from 'react';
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
  Button,
  Grid,
  Divider,
  Chip,
  Avatar,
  Skeleton,
  Alert,
  useTheme,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Print as PrintIcon,
  GetApp as DownloadIcon,
  QrCode as QrCodeIcon,
  VerifiedUser as VerifiedUserIcon,
  School as SchoolIcon,
} from '@mui/icons-material';
import { useSelector } from 'react-redux';
import { useFetch } from '../../hooks/useFetch';
import { useOfflineData } from '../../hooks/useOfflineData';
import mockDataService from '../../utils/mockDataService';
import { SyncEntityType } from '../../utils/syncService';
import QRCodeGenerator from '../common/QRCodeGenerator';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface Course {
  courseCode: string;
  courseTitle: string;
  creditHours: number;
  grade: string;
  gradePoint: number;
}

interface StudentResult {
  student: {
    id: string;
    name: string;
    matricNumber: string;
    program: string;
    level: string;
    academicYear: string;
    semester: string;
  };
  results: Course[];
  summary: {
    totalCreditHours: number;
    gpa: number;
    cgpa: number;
    standing: string;
  };
}

interface StudentResultStatementProps {
  studentId?: string;
  academicYear?: string;
  semester?: string;
  showActions?: boolean;
}

/**
 * Component for displaying student result statements
 */
const StudentResultStatement: React.FC<StudentResultStatementProps> = ({
  studentId,
  academicYear,
  semester,
  showActions = true,
}) => {
  const theme = useTheme();
  const resultRef = useRef<HTMLDivElement>(null);
  const [resultData, setResultData] = useState<StudentResult | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(!navigator.onLine);
  const [verificationUrl, setVerificationUrl] = useState<string>('');
  
  // Get auth state from Redux
  const { token, user } = useSelector((state: any) => state.auth);
  
  // Use the current user's ID if studentId is not provided
  const effectiveStudentId = studentId || user?.id;
  
  // Fetch result data from API
  const { data, loading: fetchLoading, error, isOffline: dataOffline } = useFetch({
    url: `/api/results/student/${effectiveStudentId}${academicYear ? `/${academicYear}` : ''}${semester ? `/${semester}` : ''}`,
    dependencies: [effectiveStudentId, academicYear, semester],
    autoFetch: navigator.onLine, // Only fetch if online
  });
  
  // Use offline data hook as backup
  const { 
    data: offlineData, 
    loading: offlineLoading, 
    saveOfflineItem 
  } = useOfflineData<StudentResult>(
    SyncEntityType.RESULT,
    async () => {
      // This function is used to fetch data when online
      // It's not used directly here since we're using useFetch
      return Promise.resolve([]);
    },
    {
      key: `student_result_${effectiveStudentId}_${academicYear || 'current'}_${semester || 'current'}`,
      ttl: 30 * 24 * 60 * 60 * 1000, // 30 days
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
  
  // Set result data
  useEffect(() => {
    if (data && !isOffline) {
      // Use API data when online
      setResultData(data);
      
      // Save to offline storage
      saveOfflineItem(data);
    } else if ((isOffline || error) && offlineData) {
      // Use offline data when offline or on error
      setResultData(offlineData);
    } else if ((isOffline || error) && !offlineData) {
      // Use mock data when offline and no cached data
      const mockData = mockDataService.getStudentResult(effectiveStudentId);
      setResultData(mockData);
    }
  }, [data, offlineData, isOffline, error, effectiveStudentId, saveOfflineItem]);
  
  // Generate verification URL
  useEffect(() => {
    if (resultData) {
      const baseUrl = window.location.origin;
      const verifyUrl = `${baseUrl}/verify/result/${resultData.student.matricNumber}`;
      setVerificationUrl(verifyUrl);
    }
  }, [resultData]);
  
  // Handle print result
  const handlePrint = () => {
    window.print();
  };
  
  // Handle download as PDF
  const handleDownloadPDF = async () => {
    if (!resultRef.current || !resultData) return;
    
    try {
      const canvas = await html2canvas(resultRef.current, {
        scale: 2,
        logging: false,
        useCORS: true,
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
      
      const imgWidth = 210; // A4 width in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      pdf.save(`Result_Statement_${resultData.student.matricNumber}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      // Show error notification
    }
  };
  
  // Get grade color
  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A':
      case 'A+':
        return theme.palette.success.main;
      case 'A-':
      case 'B+':
      case 'B':
        return theme.palette.info.main;
      case 'B-':
      case 'C+':
      case 'C':
        return theme.palette.warning.light;
      case 'C-':
      case 'D+':
      case 'D':
        return theme.palette.warning.main;
      case 'F':
        return theme.palette.error.main;
      default:
        return theme.palette.text.primary;
    }
  };
  
  // Get standing color
  const getStandingColor = (standing: string) => {
    if (standing.includes('Good')) return theme.palette.success.main;
    if (standing.includes('Probation')) return theme.palette.warning.main;
    if (standing.includes('Dismissed')) return theme.palette.error.main;
    return theme.palette.info.main;
  };
  
  // Show loading state
  if ((fetchLoading || offlineLoading) && !resultData) {
    return (
      <Box sx={{ flexGrow: 1 }}>
        <Paper sx={{ p: 3, mb: 3 }}>
          <Grid container spacing={2}>
            <Grid item xs={12} md={8}>
              <Skeleton variant="text" width="60%" height={40} animation="wave" />
              <Skeleton variant="text" width="40%" height={24} animation="wave" />
            </Grid>
            <Grid item xs={12} md={4} sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Skeleton variant="circular" width={100} height={100} animation="wave" />
            </Grid>
          </Grid>
        </Paper>
        
        <Paper sx={{ p: 3, mb: 3 }}>
          <Skeleton variant="text" width="40%" height={32} animation="wave" />
          <Skeleton variant="rectangular" height={200} animation="wave" sx={{ my: 2 }} />
        </Paper>
        
        <Paper sx={{ p: 3 }}>
          <Skeleton variant="text" width="30%" height={32} animation="wave" />
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6} md={3}>
              <Skeleton variant="rectangular" height={80} animation="wave" />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Skeleton variant="rectangular" height={80} animation="wave" />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Skeleton variant="rectangular" height={80} animation="wave" />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Skeleton variant="rectangular" height={80} animation="wave" />
            </Grid>
          </Grid>
        </Paper>
      </Box>
    );
  }
  
  // Show error state
  if (error && !resultData) {
    return (
      <Alert severity="error" sx={{ mb: 3 }}>
        Failed to load student result. Please try again later.
      </Alert>
    );
  }
  
  // If no data available
  if (!resultData) {
    return (
      <Alert severity="info" sx={{ mb: 3 }}>
        No result data available for this student.
      </Alert>
    );
  }
  
  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Offline Alert */}
      {isOffline && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          You are currently offline. Showing cached result data.
        </Alert>
      )}
      
      {/* Printable Result Statement */}
      <Box ref={resultRef} className="printable-content">
        {/* Header */}
        <Paper sx={{ p: 3, mb: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={8}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <SchoolIcon sx={{ fontSize: 32, mr: 1, color: 'primary.main' }} />
                <Typography variant="h4">
                  University of Makeni
                </Typography>
              </Box>
              <Typography variant="h5" gutterBottom>
                Student Result Statement
              </Typography>
              <Typography variant="body1" color="text.secondary">
                {resultData.student.academicYear} - {resultData.student.semester} Semester
              </Typography>
            </Grid>
            <Grid item xs={12} md={4} sx={{ display: 'flex', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}>
              <Box sx={{ textAlign: { xs: 'left', md: 'right' } }}>
                <QRCodeGenerator value={verificationUrl} size={100} />
                <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                  Scan to verify
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </Paper>
        
        {/* Student Information */}
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Student Information
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">
                Student Name
              </Typography>
              <Typography variant="body1" gutterBottom>
                {resultData.student.name}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">
                Matric Number
              </Typography>
              <Typography variant="body1" gutterBottom>
                {resultData.student.matricNumber}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">
                Program
              </Typography>
              <Typography variant="body1" gutterBottom>
                {resultData.student.program}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">
                Level
              </Typography>
              <Typography variant="body1" gutterBottom>
                {resultData.student.level}
              </Typography>
            </Grid>
          </Grid>
        </Paper>
        
        {/* Course Results */}
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Course Results
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <TableContainer>
            <Table aria-label="course results table">
              <TableHead>
                <TableRow sx={{ bgcolor: 'primary.main' }}>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Course Code</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Course Title</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Credit Hours</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Grade</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Grade Point</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {resultData.results.map((course, index) => (
                  <TableRow key={index} hover>
                    <TableCell>{course.courseCode}</TableCell>
                    <TableCell>{course.courseTitle}</TableCell>
                    <TableCell>{course.creditHours}</TableCell>
                    <TableCell>
                      <Chip
                        label={course.grade}
                        size="small"
                        sx={{
                          bgcolor: getGradeColor(course.grade),
                          color: 'white',
                          fontWeight: 'bold',
                        }}
                      />
                    </TableCell>
                    <TableCell>{course.gradePoint.toFixed(1)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
        
        {/* Summary */}
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Summary
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6} md={3}>
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  bgcolor: 'background.default',
                  textAlign: 'center',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                }}
              >
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Total Credit Hours
                </Typography>
                <Typography variant="h4" color="primary.main">
                  {resultData.summary.totalCreditHours}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  bgcolor: 'background.default',
                  textAlign: 'center',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                }}
              >
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  GPA (This Semester)
                </Typography>
                <Typography variant="h4" color="primary.main">
                  {resultData.summary.gpa.toFixed(2)}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  bgcolor: 'background.default',
                  textAlign: 'center',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                }}
              >
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  CGPA (Cumulative)
                </Typography>
                <Typography variant="h4" color="primary.main">
                  {resultData.summary.cgpa.toFixed(2)}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  bgcolor: 'background.default',
                  textAlign: 'center',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                }}
              >
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Academic Standing
                </Typography>
                <Chip
                  label={resultData.summary.standing}
                  sx={{
                    bgcolor: getStandingColor(resultData.summary.standing),
                    color: 'white',
                    fontWeight: 'bold',
                  }}
                />
              </Paper>
            </Grid>
          </Grid>
          
          {/* Verification */}
          <Box sx={{ mt: 3, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <VerifiedUserIcon color="success" sx={{ mr: 1 }} />
            <Typography variant="body2" color="text.secondary">
              This result statement is officially verified by the University of Makeni Examination Office.
            </Typography>
          </Box>
        </Paper>
      </Box>
      
      {/* Actions */}
      {showActions && (
        <Paper sx={{ p: 2, mt: 3, display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<PrintIcon />}
            onClick={handlePrint}
          >
            Print
          </Button>
          <Button
            variant="contained"
            startIcon={<DownloadIcon />}
            onClick={handleDownloadPDF}
          >
            Download PDF
          </Button>
        </Paper>
      )}
    </Box>
  );
};

export default StudentResultStatement;