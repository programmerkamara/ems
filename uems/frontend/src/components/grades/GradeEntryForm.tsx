import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
  Divider,
  FormControl,
  FormControlLabel,
  FormHelperText,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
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
} from '@mui/material';
import {
  Save as SaveIcon,
  Send as SendIcon,
  CloudUpload as UploadIcon,
  CloudDownload as DownloadIcon,
  Help as HelpIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import { useTheme } from '@mui/material/styles';
import { useOfflineForm } from '../../hooks/useOfflineForm';
import DataImport from '../common/DataImport';
import DataExport from '../common/DataExport';

interface Student {
  id: string | number;
  student_id: string;
  name: string;
  attendance_percentage?: number;
  is_eligible_for_exam?: boolean;
}

interface GradeData {
  student_id: string | number;
  ca_score?: number | null;
  exam_score?: number | null;
  special_status?: string | null;
  comments?: string | null;
}

interface GradeEntryFormProps {
  courseId: string | number;
  courseTitle: string;
  courseCode: string;
  students: Student[];
  existingGrades?: Record<string, GradeData>;
  onSubmit: (grades: GradeData[], isDraft: boolean) => Promise<void>;
  onImport?: (grades: GradeData[]) => Promise<void>;
  isExamGradeEntry?: boolean;
  readOnly?: boolean;
  loading?: boolean;
  error?: string | null;
}

/**
 * Component for entering and submitting grades
 */
const GradeEntryForm: React.FC<GradeEntryFormProps> = ({
  courseId,
  courseTitle,
  courseCode,
  students,
  existingGrades = {},
  onSubmit,
  onImport,
  isExamGradeEntry = false,
  readOnly = false,
  loading: externalLoading = false,
  error: externalError = null,
}) => {
  const theme = useTheme();
  const [grades, setGrades] = useState<Record<string, GradeData>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isDraft, setIsDraft] = useState<boolean>(true);
  const [selectedSpecialStatus, setSelectedSpecialStatus] = useState<string | null>(null);
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState<boolean>(false);

  const { submit, loading: submitLoading, error: submitError } = useOfflineForm<GradeData[]>({
    endpoint: `/api/grades/${isExamGradeEntry ? 'exam' : 'ca'}/${courseId}`,
    method: 'post',
    onSuccess: () => {
      // Reset form after successful submission if not in draft mode
      if (!isDraft) {
        resetForm();
      }
    },
  });

  // Initialize grades from existing data
  useEffect(() => {
    if (existingGrades && Object.keys(existingGrades).length > 0) {
      setGrades(existingGrades);
    } else {
      // Initialize empty grades for all students
      const initialGrades: Record<string, GradeData> = {};
      students.forEach((student) => {
        initialGrades[student.student_id] = {
          student_id: student.student_id,
          ca_score: null,
          exam_score: null,
          special_status: null,
          comments: null,
        };
      });
      setGrades(initialGrades);
    }
  }, [existingGrades, students]);

  // Handle select all students
  useEffect(() => {
    if (selectAll) {
      setSelectedStudents(students.map((s) => s.student_id.toString()));
    } else if (selectedStudents.length === students.length) {
      setSelectedStudents([]);
    }
  }, [selectAll, students]);

  // Validate a single grade
  const validateGrade = (
    studentId: string,
    field: 'ca_score' | 'exam_score',
    value: number | null
  ): string => {
    if (value === null) return '';

    const min = 0;
    const max = field === 'ca_score' ? 20 : 80;

    if (value < min) {
      return `Score must be at least ${min}`;
    }

    if (value > max) {
      return `Score cannot exceed ${max}`;
    }

    return '';
  };

  // Validate all grades
  const validateAllGrades = (): boolean => {
    const newErrors: Record<string, string> = {};
    let isValid = true;

    Object.entries(grades).forEach(([studentId, grade]) => {
      const field = isExamGradeEntry ? 'exam_score' : 'ca_score';
      const score = grade[field];

      // Skip validation if special status is set
      if (grade.special_status) return;

      // Skip validation if the field is empty
      if (score === null || score === undefined) {
        newErrors[studentId] = 'Score is required';
        isValid = false;
        return;
      }

      const error = validateGrade(studentId, field, score);
      if (error) {
        newErrors[studentId] = error;
        isValid = false;
      }
    });

    setErrors(newErrors);
    return isValid;
  };

  // Handle score change
  const handleScoreChange = (
    studentId: string,
    field: 'ca_score' | 'exam_score',
    value: string
  ) => {
    const numValue = value === '' ? null : parseFloat(value);
    
    setGrades((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: numValue,
        // Clear special status if score is entered
        special_status: numValue !== null ? null : prev[studentId]?.special_status,
      },
    }));

    // Validate and update errors
    if (numValue !== null) {
      const error = validateGrade(studentId, field, numValue);
      setErrors((prev) => ({
        ...prev,
        [studentId]: error,
      }));
    } else {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[studentId];
        return newErrors;
      });
    }
  };

  // Handle special status change
  const handleSpecialStatusChange = (studentId: string, status: string | null) => {
    setGrades((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        special_status: status,
        // Clear scores if special status is set
        ca_score: status ? null : prev[studentId]?.ca_score,
        exam_score: status ? null : prev[studentId]?.exam_score,
      },
    }));

    // Clear errors for this student
    setErrors((prev) => {
      const newErrors = { ...prev };
      delete newErrors[studentId];
      return newErrors;
    });
  };

  // Handle comments change
  const handleCommentsChange = (studentId: string, comments: string) => {
    setGrades((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        comments,
      },
    }));
  };

  // Handle bulk special status change
  const handleBulkSpecialStatus = () => {
    if (!selectedSpecialStatus || selectedStudents.length === 0) return;

    const updatedGrades = { ...grades };
    selectedStudents.forEach((studentId) => {
      updatedGrades[studentId] = {
        ...updatedGrades[studentId],
        special_status: selectedSpecialStatus,
        // Clear scores if special status is set
        ca_score: null,
        exam_score: null,
      };
    });

    setGrades(updatedGrades);

    // Clear errors for selected students
    const newErrors = { ...errors };
    selectedStudents.forEach((studentId) => {
      delete newErrors[studentId];
    });
    setErrors(newErrors);
  };

  // Handle student selection
  const handleStudentSelect = (studentId: string) => {
    setSelectedStudents((prev) => {
      if (prev.includes(studentId)) {
        return prev.filter((id) => id !== studentId);
      } else {
        return [...prev, studentId];
      }
    });
  };

  // Handle select all toggle
  const handleSelectAllToggle = () => {
    setSelectAll(!selectAll);
  };

  // Reset form
  const resetForm = () => {
    // Initialize empty grades for all students
    const initialGrades: Record<string, GradeData> = {};
    students.forEach((student) => {
      initialGrades[student.student_id] = {
        student_id: student.student_id,
        ca_score: null,
        exam_score: null,
        special_status: null,
        comments: null,
      };
    });
    setGrades(initialGrades);
    setErrors({});
    setSelectedStudents([]);
    setSelectAll(false);
    setSelectedSpecialStatus(null);
    setIsDraft(true);
  };

  // Handle form submission
  const handleSubmit = async (asDraft: boolean) => {
    setIsDraft(asDraft);

    // Skip validation for drafts
    if (!asDraft && !validateAllGrades()) {
      return;
    }

    // Convert grades object to array
    const gradesArray = Object.values(grades).filter((grade) => {
      const field = isExamGradeEntry ? 'exam_score' : 'ca_score';
      return grade[field] !== null || grade.special_status !== null;
    });

    try {
      await onSubmit(gradesArray, asDraft);
    } catch (error) {
      console.error('Failed to submit grades:', error);
    }
  };

  // Handle import
  const handleImport = async (importedData: GradeData[]) => {
    if (!onImport) return;

    try {
      await onImport(importedData);

      // Update local state with imported data
      const newGrades = { ...grades };
      importedData.forEach((grade) => {
        if (grade.student_id) {
          newGrades[grade.student_id.toString()] = grade;
        }
      });
      setGrades(newGrades);
    } catch (error) {
      console.error('Failed to import grades:', error);
    }
  };

  // Get field mappings for import
  const getFieldMappings = () => {
    if (isExamGradeEntry) {
      return {
        student_id: 'Student ID',
        exam_score: 'Exam Score',
        special_status: 'Special Status',
        comments: 'Comments',
      };
    } else {
      return {
        student_id: 'Student ID',
        ca_score: 'CA Score',
        special_status: 'Special Status',
        comments: 'Comments',
      };
    }
  };

  // Validate imported row
  const validateImportedRow = (row: any) => {
    const errors: string[] = [];

    // Check if student ID exists
    if (!row.student_id) {
      errors.push('Student ID is required');
    } else {
      // Check if student ID is valid
      const studentExists = students.some(
        (s) => s.student_id.toString() === row.student_id.toString()
      );
      if (!studentExists) {
        errors.push(`Student ID ${row.student_id} does not exist in this course`);
      }
    }

    // Validate score if present and no special status
    if (!row.special_status) {
      const field = isExamGradeEntry ? 'exam_score' : 'ca_score';
      const score = row[field];
      
      if (score !== null && score !== undefined) {
        const min = 0;
        const max = field === 'ca_score' ? 20 : 80;
        
        if (isNaN(score)) {
          errors.push(`${field === 'ca_score' ? 'CA' : 'Exam'} Score must be a number`);
        } else if (score < min) {
          errors.push(`${field === 'ca_score' ? 'CA' : 'Exam'} Score must be at least ${min}`);
        } else if (score > max) {
          errors.push(`${field === 'ca_score' ? 'CA' : 'Exam'} Score cannot exceed ${max}`);
        }
      }
    }

    // Validate special status if present
    if (row.special_status) {
      const validStatuses = ['I', 'DEF', 'REF', 'W'];
      if (!validStatuses.includes(row.special_status)) {
        errors.push(
          `Invalid special status. Valid values are: ${validStatuses.join(', ')}`
        );
      }
    }

    return {
      valid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
    };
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

  // Get student by ID
  const getStudentById = (studentId: string | number): Student | undefined => {
    return students.find((s) => s.student_id.toString() === studentId.toString());
  };

  // Get grade status icon
  const getGradeStatusIcon = (studentId: string) => {
    const grade = grades[studentId];
    const error = errors[studentId];
    
    if (error) {
      return (
        <Tooltip title={error}>
          <ErrorIcon color="error" fontSize="small" />
        </Tooltip>
      );
    }
    
    if (grade.special_status) {
      return (
        <Tooltip title={`Special Status: ${getSpecialStatusDisplay(grade.special_status)}`}>
          <WarningIcon color="warning" fontSize="small" />
        </Tooltip>
      );
    }
    
    const field = isExamGradeEntry ? 'exam_score' : 'ca_score';
    if (grade[field] !== null && grade[field] !== undefined) {
      return (
        <Tooltip title="Score entered">
          <CheckCircleIcon color="success" fontSize="small" />
        </Tooltip>
      );
    }
    
    return null;
  };

  // Loading state
  const isLoading = externalLoading || submitLoading;
  
  // Error state
  const errorMessage = externalError || submitError?.message || null;

  return (
    <Paper elevation={3} sx={{ p: 3 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" gutterBottom>
          {isExamGradeEntry ? 'Exam Grade Entry' : 'Continuous Assessment Grade Entry'}
        </Typography>
        <Typography variant="subtitle1" color="textSecondary">
          {courseCode} - {courseTitle}
        </Typography>
      </Box>

      <Divider sx={{ mb: 3 }} />

      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="subtitle2" gutterBottom>
            Total Students: {students.length}
          </Typography>
          <Typography variant="subtitle2" gutterBottom>
            Grades Entered: {Object.values(grades).filter(
              (g) => g[isExamGradeEntry ? 'exam_score' : 'ca_score'] !== null || g.special_status !== null
            ).length}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 1 }}>
          {onImport && (
            <DataImport
              onImport={handleImport}
              fieldMappings={getFieldMappings()}
              requiredFields={['student_id']}
              validateRow={validateImportedRow}
              buttonLabel="Import Grades"
              title={`Import ${isExamGradeEntry ? 'Exam' : 'CA'} Grades`}
            />
          )}
          
          <DataExport
            data={Object.entries(grades).map(([studentId, grade]) => {
              const student = getStudentById(studentId);
              return {
                student_id: studentId,
                name: student?.name || '',
                [isExamGradeEntry ? 'exam_score' : 'ca_score']: grade[isExamGradeEntry ? 'exam_score' : 'ca_score'],
                special_status: grade.special_status,
                special_status_display: getSpecialStatusDisplay(grade.special_status),
                comments: grade.comments,
              };
            })}
            filename={`${courseCode}_${isExamGradeEntry ? 'Exam' : 'CA'}_Grades`}
            title={`Export ${isExamGradeEntry ? 'Exam' : 'CA'} Grades`}
          />
        </Box>
      </Box>

      {/* Bulk Actions */}
      {!readOnly && (
        <Card variant="outlined" sx={{ mb: 3 }}>
          <CardHeader title="Bulk Actions" />
          <Divider />
          <CardContent>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={4}>
                <FormControl fullWidth>
                  <Typography variant="subtitle2" gutterBottom>
                    Apply Special Status to Selected Students
                  </Typography>
                  <Select
                    value={selectedSpecialStatus || ''}
                    onChange={(e: SelectChangeEvent) => 
                      setSelectedSpecialStatus(e.target.value === '' ? null : e.target.value)
                    }
                    displayEmpty
                  >
                    <MenuItem value="">
                      <em>Select Status</em>
                    </MenuItem>
                    <MenuItem value="I">Incomplete (I)</MenuItem>
                    <MenuItem value="DEF">Deferred (DEF)</MenuItem>
                    <MenuItem value="REF">Reference (REF)</MenuItem>
                    <MenuItem value="W">Withdrawn (W)</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={4}>
                <Button
                  variant="contained"
                  color="primary"
                  onClick={handleBulkSpecialStatus}
                  disabled={!selectedSpecialStatus || selectedStudents.length === 0}
                >
                  Apply to Selected ({selectedStudents.length})
                </Button>
              </Grid>
              <Grid item xs={12} md={4}>
                <FormHelperText>
                  Note: Applying a special status will clear any existing scores for the selected students.
                </FormHelperText>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Grade Entry Table */}
      <TableContainer component={Paper} variant="outlined" sx={{ mb: 3, maxHeight: 600 }}>
        <Table stickyHeader>
          <TableHead>
            <TableRow>
              {!readOnly && (
                <TableCell padding="checkbox">
                  <FormControlLabel
                    control={
                      <Radio
                        checked={selectAll}
                        onChange={handleSelectAllToggle}
                        size="small"
                      />
                    }
                    label=""
                  />
                </TableCell>
              )}
              <TableCell>Student ID</TableCell>
              <TableCell>Name</TableCell>
              {!isExamGradeEntry && (
                <TableCell align="center">
                  Attendance
                  <Tooltip title="Minimum attendance required for exam eligibility is 70%">
                    <IconButton size="small">
                      <HelpIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              )}
              <TableCell align="center">
                {isExamGradeEntry ? 'Exam Score (80%)' : 'CA Score (20%)'}
              </TableCell>
              <TableCell align="center">Special Status</TableCell>
              <TableCell>Comments</TableCell>
              <TableCell align="center">Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {students.map((student) => {
              const studentId = student.student_id.toString();
              const grade = grades[studentId] || {
                student_id: studentId,
                ca_score: null,
                exam_score: null,
                special_status: null,
                comments: null,
              };
              const error = errors[studentId];
              const isSelected = selectedStudents.includes(studentId);
              const isEligible = student.is_eligible_for_exam !== false;

              return (
                <TableRow
                  key={studentId}
                  sx={{
                    backgroundColor: error
                      ? theme.palette.error.light
                      : isSelected
                      ? theme.palette.action.selected
                      : 'inherit',
                    opacity: isEligible ? 1 : 0.6,
                  }}
                >
                  {!readOnly && (
                    <TableCell padding="checkbox">
                      <FormControlLabel
                        control={
                          <Radio
                            checked={isSelected}
                            onChange={() => handleStudentSelect(studentId)}
                            size="small"
                          />
                        }
                        label=""
                      />
                    </TableCell>
                  )}
                  <TableCell>{student.student_id}</TableCell>
                  <TableCell>{student.name}</TableCell>
                  {!isExamGradeEntry && (
                    <TableCell align="center">
                      <Typography
                        variant="body2"
                        color={
                          (student.attendance_percentage || 0) < 70
                            ? 'error'
                            : 'textPrimary'
                        }
                        fontWeight={
                          (student.attendance_percentage || 0) < 70 ? 'bold' : 'normal'
                        }
                      >
                        {student.attendance_percentage !== undefined
                          ? `${student.attendance_percentage}%`
                          : 'N/A'}
                      </Typography>
                    </TableCell>
                  )}
                  <TableCell align="center">
                    <TextField
                      type="number"
                      value={
                        grade[isExamGradeEntry ? 'exam_score' : 'ca_score'] !== null
                          ? grade[isExamGradeEntry ? 'exam_score' : 'ca_score']
                          : ''
                      }
                      onChange={(e) =>
                        handleScoreChange(
                          studentId,
                          isExamGradeEntry ? 'exam_score' : 'ca_score',
                          e.target.value
                        )
                      }
                      inputProps={{
                        min: 0,
                        max: isExamGradeEntry ? 80 : 20,
                        step: 0.5,
                      }}
                      error={!!error}
                      helperText={error}
                      disabled={
                        readOnly ||
                        !!grade.special_status ||
                        (isExamGradeEntry && !isEligible)
                      }
                      size="small"
                      sx={{ width: '100px' }}
                      InputProps={{
                        endAdornment: isExamGradeEntry ? (
                          <InputAdornment position="end">/80</InputAdornment>
                        ) : (
                          <InputAdornment position="end">/20</InputAdornment>
                        ),
                      }}
                    />
                  </TableCell>
                  <TableCell align="center">
                    <FormControl fullWidth size="small">
                      <Select
                        value={grade.special_status || ''}
                        onChange={(e) =>
                          handleSpecialStatusChange(
                            studentId,
                            e.target.value === '' ? null : e.target.value
                          )
                        }
                        displayEmpty
                        disabled={readOnly}
                      >
                        <MenuItem value="">None</MenuItem>
                        <MenuItem value="I">Incomplete (I)</MenuItem>
                        <MenuItem value="DEF">Deferred (DEF)</MenuItem>
                        <MenuItem value="REF">Reference (REF)</MenuItem>
                        <MenuItem value="W">Withdrawn (W)</MenuItem>
                      </Select>
                    </FormControl>
                  </TableCell>
                  <TableCell>
                    <TextField
                      value={grade.comments || ''}
                      onChange={(e) => handleCommentsChange(studentId, e.target.value)}
                      placeholder="Add comments"
                      disabled={readOnly}
                      size="small"
                      fullWidth
                      multiline
                      maxRows={2}
                    />
                  </TableCell>
                  <TableCell align="center">{getGradeStatusIcon(studentId)}</TableCell>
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
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
          <Button
            variant="outlined"
            color="primary"
            startIcon={<SaveIcon />}
            onClick={() => handleSubmit(true)}
            disabled={isLoading}
          >
            Save as Draft
          </Button>
          <Button
            variant="contained"
            color="primary"
            startIcon={isLoading ? <CircularProgress size={20} /> : <SendIcon />}
            onClick={() => handleSubmit(false)}
            disabled={isLoading || Object.keys(errors).length > 0}
          >
            Submit Grades
          </Button>
        </Box>
      )}
    </Paper>
  );
};

export default GradeEntryForm;