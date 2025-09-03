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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  AlertTitle,
} from '@mui/material';
import {
  Check as CheckIcon,
  Close as CloseIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  Info as InfoIcon,
  CheckCircle as CheckCircleIcon,
  Flag as FlagIcon,
  Comment as CommentIcon,
  Send as SendIcon,
} from '@mui/icons-material';

interface Student {
  id: string | number;
  student_id: string;
  name: string;
  attendance_percentage?: number;
}

interface GradeData {
  id: string | number;
  student_id: string | number;
  ca_score?: number | null;
  exam_score?: number | null;
  total_score?: number | null;
  letter_grade?: string | null;
  special_status?: string | null;
  comments?: string | null;
  is_validated?: boolean;
  is_approved?: boolean;
  is_published?: boolean;
  validation_issues?: string[];
}

interface GradeValidationProps {
  courseId: string | number;
  courseTitle: string;
  courseCode: string;
  students: Student[];
  grades: GradeData[];
  onValidate: (gradeId: string | number, isValidated: boolean, comments?: string) => Promise<void>;
  onBulkValidate: (gradeIds: (string | number)[], isValidated: boolean) => Promise<void>;
  onFlagIssue: (gradeId: string | number, issue: string) => Promise<void>;
  loading?: boolean;
  error?: string | null;
}

/**
 * Component for validating grades by quality assurance officers
 */
const GradeValidation: React.FC<GradeValidationProps> = ({
  courseId,
  courseTitle,
  courseCode,
  students,
  grades,
  onValidate,
  onBulkValidate,
  onFlagIssue,
  loading = false,
  error = null,
}) => {
  const theme = useTheme();
  const [selectedGrades, setSelectedGrades] = useState<(string | number)[]>([]);
  const [selectAll, setSelectAll] = useState<boolean>(false);
  const [flagDialogOpen, setFlagDialogOpen] = useState<boolean>(false);
  const [currentGradeId, setCurrentGradeId] = useState<string | number | null>(null);
  const [issueComment, setIssueComment] = useState<string>('');
  const [commentDialogOpen, setCommentDialogOpen] = useState<boolean>(false);
  const [validationComment, setValidationComment] = useState<string>('');
  const [filter, setFilter] = useState<string>('all');

  // Handle select all toggle
  useEffect(() => {
    if (selectAll) {
      setSelectedGrades(grades.map((grade) => grade.id));
    } else if (selectedGrades.length === grades.length) {
      setSelectedGrades([]);
    }
  }, [selectAll, grades]);

  // Handle grade selection
  const handleGradeSelect = (gradeId: string | number) => {
    setSelectedGrades((prev) => {
      if (prev.includes(gradeId)) {
        return prev.filter((id) => id !== gradeId);
      } else {
        return [...prev, gradeId];
      }
    });
  };

  // Handle select all toggle
  const handleSelectAllToggle = () => {
    setSelectAll(!selectAll);
  };

  // Handle validation
  const handleValidate = async (gradeId: string | number, isValidated: boolean) => {
    setCurrentGradeId(gradeId);
    if (isValidated) {
      // If validating, open comment dialog
      setValidationComment('');
      setCommentDialogOpen(true);
    } else {
      // If invalidating, just do it
      await onValidate(gradeId, false);
    }
  };

  // Handle bulk validation
  const handleBulkValidate = async (isValidated: boolean) => {
    if (selectedGrades.length === 0) return;
    await onBulkValidate(selectedGrades, isValidated);
    setSelectedGrades([]);
    setSelectAll(false);
  };

  // Handle flag issue
  const handleFlagIssueClick = (gradeId: string | number) => {
    setCurrentGradeId(gradeId);
    setIssueComment('');
    setFlagDialogOpen(true);
  };

  // Submit flag issue
  const handleSubmitIssue = async () => {
    if (!currentGradeId || !issueComment.trim()) return;
    
    await onFlagIssue(currentGradeId, issueComment);
    setFlagDialogOpen(false);
    setCurrentGradeId(null);
    setIssueComment('');
  };

  // Submit validation with comment
  const handleSubmitValidation = async () => {
    if (!currentGradeId) return;
    
    await onValidate(currentGradeId, true, validationComment);
    setCommentDialogOpen(false);
    setCurrentGradeId(null);
    setValidationComment('');
  };

  // Handle filter change
  const handleFilterChange = (event: SelectChangeEvent) => {
    setFilter(event.target.value);
  };

  // Filter grades based on selected filter
  const filteredGrades = grades.filter((grade) => {
    switch (filter) {
      case 'validated':
        return grade.is_validated;
      case 'not_validated':
        return !grade.is_validated;
      case 'issues':
        return (grade.validation_issues && grade.validation_issues.length > 0);
      default:
        return true;
    }
  });

  // Get student by ID
  const getStudentById = (studentId: string | number): Student | undefined => {
    return students.find((s) => s.student_id.toString() === studentId.toString());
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

  // Check if grade has anomalies
  const hasAnomalies = (grade: GradeData): boolean => {
    // Check for special status
    if (grade.special_status) return false;
    
    // Check if CA score is within range
    if (grade.ca_score !== null && (grade.ca_score < 0 || grade.ca_score > 20)) {
      return true;
    }
    
    // Check if exam score is within range
    if (grade.exam_score !== null && (grade.exam_score < 0 || grade.exam_score > 80)) {
      return true;
    }
    
    // Check if total score matches CA + exam
    if (
      grade.ca_score !== null &&
      grade.exam_score !== null &&
      grade.total_score !== null &&
      Math.abs((grade.ca_score + grade.exam_score) - grade.total_score) > 0.01
    ) {
      return true;
    }
    
    // Check if letter grade matches total score
    if (grade.total_score !== null && grade.letter_grade) {
      const expectedGrade = getExpectedGrade(grade.total_score);
      if (expectedGrade !== grade.letter_grade) {
        return true;
      }
    }
    
    return false;
  };

  // Get expected letter grade based on total score
  const getExpectedGrade = (totalScore: number): string => {
    if (totalScore >= 80) return 'A';
    if (totalScore >= 75) return 'A-';
    if (totalScore >= 70) return 'B+';
    if (totalScore >= 65) return 'B';
    if (totalScore >= 60) return 'B-';
    if (totalScore >= 55) return 'C+';
    if (totalScore >= 50) return 'C';
    if (totalScore >= 45) return 'C-';
    if (totalScore >= 40) return 'D+';
    if (totalScore >= 35) return 'D';
    return 'F';
  };

  return (
    <Paper elevation={3} sx={{ p: 3 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" gutterBottom>
          Grade Validation
        </Typography>
        <Typography variant="subtitle1" color="textSecondary">
          {courseCode} - {courseTitle}
        </Typography>
      </Box>

      <Divider sx={{ mb: 3 }} />

      {/* Summary */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Total Grades
              </Typography>
              <Typography variant="h4">{grades.length}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Validated
              </Typography>
              <Typography variant="h4" color="success.main">
                {grades.filter((g) => g.is_validated).length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Pending
              </Typography>
              <Typography variant="h4" color="warning.main">
                {grades.filter((g) => !g.is_validated).length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Issues
              </Typography>
              <Typography variant="h4" color="error.main">
                {grades.filter((g) => g.validation_issues && g.validation_issues.length > 0).length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters and Actions */}
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <FormControl sx={{ minWidth: 200 }}>
          <InputLabel>Filter</InputLabel>
          <Select
            value={filter}
            label="Filter"
            onChange={handleFilterChange}
          >
            <MenuItem value="all">All Grades</MenuItem>
            <MenuItem value="validated">Validated</MenuItem>
            <MenuItem value="not_validated">Not Validated</MenuItem>
            <MenuItem value="issues">With Issues</MenuItem>
          </Select>
        </FormControl>

        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            color="success"
            startIcon={<CheckIcon />}
            onClick={() => handleBulkValidate(true)}
            disabled={selectedGrades.length === 0 || loading}
          >
            Validate Selected ({selectedGrades.length})
          </Button>
          <Button
            variant="outlined"
            color="error"
            startIcon={<CloseIcon />}
            onClick={() => handleBulkValidate(false)}
            disabled={selectedGrades.length === 0 || loading}
          >
            Invalidate Selected
          </Button>
        </Box>
      </Box>

      {/* Grades Table */}
      <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">
                <Tooltip title={selectAll ? "Deselect All" : "Select All"}>
                  <IconButton onClick={handleSelectAllToggle} size="small">
                    {selectAll ? <CheckCircleIcon color="primary" /> : <CheckCircleIcon color="disabled" />}
                  </IconButton>
                </Tooltip>
              </TableCell>
              <TableCell>Student</TableCell>
              <TableCell align="center">CA Score (20%)</TableCell>
              <TableCell align="center">Exam Score (80%)</TableCell>
              <TableCell align="center">Total Score</TableCell>
              <TableCell align="center">Grade</TableCell>
              <TableCell align="center">Special Status</TableCell>
              <TableCell align="center">Status</TableCell>
              <TableCell align="center">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredGrades.map((grade) => {
              const student = getStudentById(grade.student_id);
              const isSelected = selectedGrades.includes(grade.id);
              const hasIssues = grade.validation_issues && grade.validation_issues.length > 0;
              const hasAnomaly = hasAnomalies(grade);

              return (
                <TableRow
                  key={grade.id}
                  sx={{
                    bgcolor: isSelected
                      ? theme.palette.action.selected
                      : hasIssues
                      ? theme.palette.error.light
                      : hasAnomaly
                      ? theme.palette.warning.light
                      : 'inherit',
                  }}
                >
                  <TableCell padding="checkbox">
                    <IconButton
                      onClick={() => handleGradeSelect(grade.id)}
                      size="small"
                    >
                      {isSelected ? <CheckCircleIcon color="primary" /> : <CheckCircleIcon color="disabled" />}
                    </IconButton>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{student?.name || 'Unknown Student'}</Typography>
                    <Typography variant="caption" color="textSecondary">
                      {student?.student_id || grade.student_id}
                    </Typography>
                    {student?.attendance_percentage !== undefined && (
                      <Typography
                        variant="caption"
                        display="block"
                        color={
                          student.attendance_percentage < 70
                            ? 'error'
                            : 'textSecondary'
                        }
                      >
                        Attendance: {student.attendance_percentage}%
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell align="center">
                    {grade.special_status ? (
                      <Typography variant="body2" color="textSecondary">
                        N/A
                      </Typography>
                    ) : (
                      <Typography variant="body2">
                        {grade.ca_score !== null ? grade.ca_score : 'Not Set'}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell align="center">
                    {grade.special_status ? (
                      <Typography variant="body2" color="textSecondary">
                        N/A
                      </Typography>
                    ) : (
                      <Typography variant="body2">
                        {grade.exam_score !== null ? grade.exam_score : 'Not Set'}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell align="center">
                    {grade.special_status ? (
                      <Typography variant="body2" color="textSecondary">
                        N/A
                      </Typography>
                    ) : (
                      <Typography variant="body2" fontWeight="bold">
                        {grade.total_score !== null ? grade.total_score : 'Not Set'}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell align="center">
                    {grade.special_status ? (
                      <Typography variant="body2" color="textSecondary">
                        N/A
                      </Typography>
                    ) : (
                      <Typography
                        variant="body2"
                        fontWeight="bold"
                        sx={{ color: getGradeColor(grade.letter_grade) }}
                      >
                        {grade.letter_grade || 'Not Set'}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell align="center">
                    {grade.special_status ? (
                      <Chip
                        label={getSpecialStatusDisplay(grade.special_status)}
                        size="small"
                        color="secondary"
                      />
                    ) : (
                      <Typography variant="body2" color="textSecondary">
                        None
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell align="center">
                    {grade.is_validated ? (
                      <Chip
                        label="Validated"
                        size="small"
                        color="success"
                        icon={<CheckIcon />}
                      />
                    ) : (
                      <Chip
                        label="Pending"
                        size="small"
                        color="warning"
                        icon={<WarningIcon />}
                      />
                    )}
                  </TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                      {grade.is_validated ? (
                        <Tooltip title="Invalidate">
                          <IconButton
                            color="error"
                            onClick={() => handleValidate(grade.id, false)}
                            disabled={loading}
                            size="small"
                          >
                            <CloseIcon />
                          </IconButton>
                        </Tooltip>
                      ) : (
                        <Tooltip title="Validate">
                          <IconButton
                            color="success"
                            onClick={() => handleValidate(grade.id, true)}
                            disabled={loading}
                            size="small"
                          >
                            <CheckIcon />
                          </IconButton>
                        </Tooltip>
                      )}
                      <Tooltip title="Flag Issue">
                        <IconButton
                          color="warning"
                          onClick={() => handleFlagIssueClick(grade.id)}
                          disabled={loading}
                          size="small"
                        >
                          <FlagIcon />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {filteredGrades.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 3 }}>
          <Typography variant="body1" color="textSecondary">
            No grades match the selected filter.
          </Typography>
        </Box>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          <AlertTitle>Error</AlertTitle>
          {error}
        </Alert>
      )}

      {/* Flag Issue Dialog */}
      <Dialog open={flagDialogOpen} onClose={() => setFlagDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Flag Issue</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Issue Description"
            fullWidth
            multiline
            rows={4}
            value={issueComment}
            onChange={(e) => setIssueComment(e.target.value)}
            placeholder="Describe the issue with this grade..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFlagDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleSubmitIssue}
            color="warning"
            variant="contained"
            disabled={!issueComment.trim()}
            startIcon={<FlagIcon />}
          >
            Flag Issue
          </Button>
        </DialogActions>
      </Dialog>

      {/* Validation Comment Dialog */}
      <Dialog open={commentDialogOpen} onClose={() => setCommentDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Validation Comment</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Comment (Optional)"
            fullWidth
            multiline
            rows={4}
            value={validationComment}
            onChange={(e) => setValidationComment(e.target.value)}
            placeholder="Add any comments about this validation..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCommentDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleSubmitValidation}
            color="success"
            variant="contained"
            startIcon={<SendIcon />}
          >
            Validate
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default GradeValidation;