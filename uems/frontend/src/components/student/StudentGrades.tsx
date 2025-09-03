import React, { useState } from 'react';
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
  Typography,
  useTheme,
  Tabs,
  Tab,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  School as SchoolIcon,
  Assessment as AssessmentIcon,
  Download as DownloadIcon,
  Print as PrintIcon,
  Share as ShareIcon,
  Visibility as VisibilityIcon,
  QrCode as QrCodeIcon,
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';

interface Course {
  id: string | number;
  code: string;
  title: string;
  credit_hours: number;
  semester: string;
  academic_year: string;
  lecturer: string;
}

interface Grade {
  id: string | number;
  course_id: string | number;
  ca_score: number | null;
  exam_score: number | null;
  total_score: number | null;
  letter_grade: string | null;
  special_status: string | null;
  is_published: boolean;
  verification_code: string;
}

interface SemesterResult {
  semester: string;
  academic_year: string;
  courses: Course[];
  grades: Record<string | number, Grade>;
  gpa: number;
  total_credit_hours: number;
}

interface StudentGradesProps {
  studentName: string;
  studentId: string;
  program: string;
  department: string;
  faculty: string;
  semesterResults: SemesterResult[];
  cgpa: number;
  totalCreditHours: number;
  onViewStatement: (semester: string, academicYear: string) => void;
  onDownloadStatement: (semester: string, academicYear: string) => void;
  onPrintStatement: (semester: string, academicYear: string) => void;
  onShareStatement: (semester: string, academicYear: string) => void;
}

/**
 * Component for students to view their grades
 */
const StudentGrades: React.FC<StudentGradesProps> = ({
  studentName,
  studentId,
  program,
  department,
  faculty,
  semesterResults,
  cgpa,
  totalCreditHours,
  onViewStatement,
  onDownloadStatement,
  onPrintStatement,
  onShareStatement,
}) => {
  const theme = useTheme();
  const [selectedSemester, setSelectedSemester] = useState<number>(0);
  const [tabValue, setTabValue] = useState<number>(0);

  // Handle semester change
  const handleSemesterChange = (event: SelectChangeEvent) => {
    setSelectedSemester(Number(event.target.value));
  };

  // Handle tab change
  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  // Get current semester result
  const currentSemesterResult = semesterResults[selectedSemester];

  // Get letter grade color
  const getGradeColor = (grade: string | null): string => {
    if (!grade) return theme.palette.text.primary;
    
    switch (grade) {
      case 'A':
      case 'A+':
      case 'A-':
        return theme.palette.success.main;
      case 'B+':
      case 'B':
      case 'B-':
        return theme.palette.info.main;
      case 'C+':
      case 'C':
        return theme.palette.warning.main;
      case 'C-':
      case 'D+':
      case 'D':
        return theme.palette.warning.dark;
      case 'F':
        return theme.palette.error.main;
      default:
        return theme.palette.text.primary;
    }
  };

  // Get GPA color
  const getGPAColor = (gpa: number): string => {
    if (gpa >= 3.5) return theme.palette.success.main;
    if (gpa >= 2.5) return theme.palette.info.main;
    if (gpa >= 2.0) return theme.palette.warning.main;
    return theme.palette.error.main;
  };

  // Get special status display
  const getSpecialStatusDisplay = (status: string | null): string => {
    if (!status) return '';
    
    switch (status) {
      case 'I':
        return 'Incomplete';
      case 'DEF':
        return 'Deferred';
      case 'REF':
        return 'Reference';
      case 'W':
        return 'Withdrawn';
      default:
        return status;
    }
  };

  return (
    <Paper elevation={3} sx={{ p: 3 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" gutterBottom>
          My Grades
        </Typography>
        <Typography variant="subtitle1" color="textSecondary">
          {program} - {department}
        </Typography>
      </Box>

      <Divider sx={{ mb: 3 }} />

      {/* Summary */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Box
                  sx={{
                    bgcolor: 'primary.light',
                    color: 'primary.main',
                    p: 1,
                    borderRadius: 1,
                    mr: 2,
                  }}
                >
                  <SchoolIcon />
                </Box>
                <Typography variant="h6">CGPA</Typography>
              </Box>
              <Typography
                variant="h4"
                sx={{ fontWeight: 'bold', color: getGPAColor(cgpa) }}
              >
                {cgpa.toFixed(2)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Box
                  sx={{
                    bgcolor: 'secondary.light',
                    color: 'secondary.main',
                    p: 1,
                    borderRadius: 1,
                    mr: 2,
                  }}
                >
                  <AssessmentIcon />
                </Box>
                <Typography variant="h6">Credit Hours</Typography>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                {totalCreditHours}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Box
                  sx={{
                    bgcolor: 'info.light',
                    color: 'info.main',
                    p: 1,
                    borderRadius: 1,
                    mr: 2,
                  }}
                >
                  <SchoolIcon />
                </Box>
                <Typography variant="h6">Semesters</Typography>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                {semesterResults.length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <Button
                variant="contained"
                color="primary"
                fullWidth
                component={RouterLink}
                to="/results/statement"
                startIcon={<VisibilityIcon />}
              >
                View Full Statement
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Semester Selection */}
      <Box sx={{ mb: 3 }}>
        <FormControl fullWidth>
          <InputLabel>Select Semester</InputLabel>
          <Select
            value={selectedSemester.toString()}
            label="Select Semester"
            onChange={handleSemesterChange}
          >
            {semesterResults.map((result, index) => (
              <MenuItem key={index} value={index}>
                {result.semester} - {result.academic_year}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {currentSemesterResult && (
        <>
          {/* Semester Header */}
          <Card sx={{ mb: 3 }}>
            <CardHeader
              title={`${currentSemesterResult.semester} - ${currentSemesterResult.academic_year}`}
              subheader={`GPA: ${currentSemesterResult.gpa.toFixed(2)} | Credit Hours: ${currentSemesterResult.total_credit_hours}`}
              action={
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Tooltip title="View Statement">
                    <IconButton
                      onClick={() => onViewStatement(currentSemesterResult.semester, currentSemesterResult.academic_year)}
                    >
                      <VisibilityIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Download Statement">
                    <IconButton
                      onClick={() => onDownloadStatement(currentSemesterResult.semester, currentSemesterResult.academic_year)}
                    >
                      <DownloadIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Print Statement">
                    <IconButton
                      onClick={() => onPrintStatement(currentSemesterResult.semester, currentSemesterResult.academic_year)}
                    >
                      <PrintIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Share Statement">
                    <IconButton
                      onClick={() => onShareStatement(currentSemesterResult.semester, currentSemesterResult.academic_year)}
                    >
                      <ShareIcon />
                    </IconButton>
                  </Tooltip>
                </Box>
              }
            />
            <Divider />
            <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
              <Tabs value={tabValue} onChange={handleTabChange} aria-label="grade tabs">
                <Tab label="Grades" id="tab-0" />
                <Tab label="Statistics" id="tab-1" />
              </Tabs>
            </Box>
            <CardContent>
              {tabValue === 0 && (
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Course</TableCell>
                        <TableCell align="center">Credit Hours</TableCell>
                        <TableCell align="center">CA Score (20%)</TableCell>
                        <TableCell align="center">Exam Score (80%)</TableCell>
                        <TableCell align="center">Total Score</TableCell>
                        <TableCell align="center">Grade</TableCell>
                        <TableCell align="center">Status</TableCell>
                        <TableCell align="center">Verify</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {currentSemesterResult.courses.map((course) => {
                        const grade = currentSemesterResult.grades[course.id];
                        
                        return (
                          <TableRow key={course.id}>
                            <TableCell>
                              <Typography variant="body2" fontWeight="medium">
                                {course.code}
                              </Typography>
                              <Typography variant="body2">
                                {course.title}
                              </Typography>
                              <Typography variant="caption" color="textSecondary">
                                {course.lecturer}
                              </Typography>
                            </TableCell>
                            <TableCell align="center">
                              {course.credit_hours}
                            </TableCell>
                            <TableCell align="center">
                              {grade?.special_status ? (
                                <Typography variant="body2" color="textSecondary">
                                  N/A
                                </Typography>
                              ) : grade?.ca_score !== null ? (
                                <Typography variant="body2">
                                  {grade.ca_score}
                                </Typography>
                              ) : (
                                <Typography variant="body2" color="textSecondary">
                                  Pending
                                </Typography>
                              )}
                            </TableCell>
                            <TableCell align="center">
                              {grade?.special_status ? (
                                <Typography variant="body2" color="textSecondary">
                                  N/A
                                </Typography>
                              ) : grade?.exam_score !== null ? (
                                <Typography variant="body2">
                                  {grade.exam_score}
                                </Typography>
                              ) : (
                                <Typography variant="body2" color="textSecondary">
                                  Pending
                                </Typography>
                              )}
                            </TableCell>
                            <TableCell align="center">
                              {grade?.special_status ? (
                                <Typography variant="body2" color="textSecondary">
                                  N/A
                                </Typography>
                              ) : grade?.total_score !== null ? (
                                <Typography variant="body2" fontWeight="bold">
                                  {grade.total_score}
                                </Typography>
                              ) : (
                                <Typography variant="body2" color="textSecondary">
                                  Pending
                                </Typography>
                              )}
                            </TableCell>
                            <TableCell align="center">
                              {grade?.special_status ? (
                                <Chip
                                  label={getSpecialStatusDisplay(grade.special_status)}
                                  size="small"
                                  color="secondary"
                                />
                              ) : grade?.letter_grade ? (
                                <Typography
                                  variant="body1"
                                  fontWeight="bold"
                                  sx={{ color: getGradeColor(grade.letter_grade) }}
                                >
                                  {grade.letter_grade}
                                </Typography>
                              ) : (
                                <Typography variant="body2" color="textSecondary">
                                  Pending
                                </Typography>
                              )}
                            </TableCell>
                            <TableCell align="center">
                              {grade?.is_published ? (
                                <Chip
                                  label="Published"
                                  size="small"
                                  color="success"
                                />
                              ) : (
                                <Chip
                                  label="Pending"
                                  size="small"
                                  color="warning"
                                />
                              )}
                            </TableCell>
                            <TableCell align="center">
                              {grade?.verification_code && (
                                <Tooltip title="Verify Result">
                                  <IconButton
                                    component={RouterLink}
                                    to={`/verify/${grade.verification_code}`}
                                    size="small"
                                  >
                                    <QrCodeIcon />
                                  </IconButton>
                                </Tooltip>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
              
              {tabValue === 1 && (
                <Box sx={{ p: 2 }}>
                  <Typography variant="h6" gutterBottom>
                    Grade Distribution
                  </Typography>
                  <Typography variant="body2" color="textSecondary" paragraph>
                    Grade statistics visualization would be displayed here.
                  </Typography>
                  
                  <Grid container spacing={2} sx={{ mt: 2 }}>
                    <Grid item xs={12} sm={6} md={4}>
                      <Card variant="outlined">
                        <CardContent>
                          <Typography variant="subtitle1" gutterBottom>
                            Highest Grade
                          </Typography>
                          <Typography variant="h5" color="success.main">
                            {/* Calculate highest grade */}
                            {Object.values(currentSemesterResult.grades)
                              .filter(g => !g.special_status && g.letter_grade)
                              .sort((a, b) => {
                                const gradeOrder = { 'A+': 0, 'A': 1, 'A-': 2, 'B+': 3, 'B': 4, 'B-': 5, 'C+': 6, 'C': 7, 'C-': 8, 'D+': 9, 'D': 10, 'F': 11 };
                                return (gradeOrder[a.letter_grade as keyof typeof gradeOrder] || 99) - 
                                       (gradeOrder[b.letter_grade as keyof typeof gradeOrder] || 99);
                              })[0]?.letter_grade || 'N/A'}
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                    <Grid item xs={12} sm={6} md={4}>
                      <Card variant="outlined">
                        <CardContent>
                          <Typography variant="subtitle1" gutterBottom>
                            Average Score
                          </Typography>
                          <Typography variant="h5" color="info.main">
                            {/* Calculate average score */}
                            {Object.values(currentSemesterResult.grades)
                              .filter(g => !g.special_status && g.total_score !== null)
                              .reduce((sum, g) => sum + (g.total_score || 0), 0) / 
                              Object.values(currentSemesterResult.grades)
                                .filter(g => !g.special_status && g.total_score !== null).length || 0
                            }
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                    <Grid item xs={12} sm={6} md={4}>
                      <Card variant="outlined">
                        <CardContent>
                          <Typography variant="subtitle1" gutterBottom>
                            Passed Courses
                          </Typography>
                          <Typography variant="h5" color="success.main">
                            {/* Calculate passed courses */}
                            {Object.values(currentSemesterResult.grades)
                              .filter(g => !g.special_status && g.letter_grade && g.letter_grade !== 'F').length} / {currentSemesterResult.courses.length}
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                  </Grid>
                </Box>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </Paper>
  );
};

export default StudentGrades;