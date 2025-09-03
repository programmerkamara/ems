import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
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
  CircularProgress,
} from '@mui/material';
import {
  Check as CheckIcon,
  Close as CloseIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Send as SendIcon,
  Visibility as VisibilityIcon,
  VerifiedUser as VerifiedUserIcon,
} from '@mui/icons-material';

interface CourseOffering {
  id: string | number;
  course_code: string;
  course_title: string;
  lecturer: string;
  department: string;
  program: string;
  semester: string;
  academic_year: string;
  total_students: number;
  validated_grades: number;
  approved_grades: number;
  published_grades: number;
  status: 'pending' | 'validated' | 'approved' | 'published' | 'incomplete';
}

interface GradeApprovalProps {
  courseOfferings: CourseOffering[];
  onViewGrades: (courseOfferingId: string | number) => void;
  onApprove: (courseOfferingId: string | number, comments?: string) => Promise<void>;
  onReject: (courseOfferingId: string | number, reason: string) => Promise<void>;
  onPublish: (courseOfferingId: string | number) => Promise<void>;
  loading?: boolean;
  error?: string | null;
}

/**
 * Component for approving grades by deans/department heads
 */
const GradeApproval: React.FC<GradeApprovalProps> = ({
  courseOfferings,
  onViewGrades,
  onApprove,
  onReject,
  onPublish,
  loading = false,
  error = null,
}) => {
  const theme = useTheme();
  const [filter, setFilter] = useState<string>('all');
  const [approvalDialogOpen, setApprovalDialogOpen] = useState<boolean>(false);
  const [rejectionDialogOpen, setRejectionDialogOpen] = useState<boolean>(false);
  const [currentCourseId, setCurrentCourseId] = useState<string | number | null>(null);
  const [approvalComment, setApprovalComment] = useState<string>('');
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Handle filter change
  const handleFilterChange = (event: SelectChangeEvent) => {
    setFilter(event.target.value);
  };

  // Handle approval
  const handleApproveClick = (courseId: string | number) => {
    setCurrentCourseId(courseId);
    setApprovalComment('');
    setApprovalDialogOpen(true);
  };

  // Handle rejection
  const handleRejectClick = (courseId: string | number) => {
    setCurrentCourseId(courseId);
    setRejectionReason('');
    setRejectionDialogOpen(true);
  };

  // Submit approval
  const handleSubmitApproval = async () => {
    if (!currentCourseId) return;
    
    await onApprove(currentCourseId, approvalComment);
    setApprovalDialogOpen(false);
    setCurrentCourseId(null);
    setApprovalComment('');
  };

  // Submit rejection
  const handleSubmitRejection = async () => {
    if (!currentCourseId || !rejectionReason.trim()) return;
    
    await onReject(currentCourseId, rejectionReason);
    setRejectionDialogOpen(false);
    setCurrentCourseId(null);
    setRejectionReason('');
  };

  // Handle publish
  const handlePublish = async (courseId: string | number) => {
    await onPublish(courseId);
  };

  // Filter course offerings based on selected filter and search query
  const filteredCourseOfferings = courseOfferings.filter((offering) => {
    // Filter by status
    const statusMatch = filter === 'all' || 
                       (filter === 'pending' && offering.status === 'validated') ||
                       (filter === 'approved' && offering.status === 'approved') ||
                       (filter === 'published' && offering.status === 'published') ||
                       (filter === 'incomplete' && offering.status === 'incomplete');
    
    // Filter by search query
    const searchMatch = !searchQuery || 
                       offering.course_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                       offering.course_title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                       offering.lecturer.toLowerCase().includes(searchQuery.toLowerCase()) ||
                       offering.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
                       offering.program.toLowerCase().includes(searchQuery.toLowerCase());
    
    return statusMatch && searchMatch;
  });

  // Get status chip color
  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'validated':
        return theme.palette.info.main;
      case 'approved':
        return theme.palette.success.main;
      case 'published':
        return theme.palette.success.dark;
      case 'incomplete':
        return theme.palette.error.main;
      default:
        return theme.palette.warning.main;
    }
  };

  // Get status label
  const getStatusLabel = (status: string): string => {
    switch (status) {
      case 'validated':
        return 'Ready for Approval';
      case 'approved':
        return 'Approved';
      case 'published':
        return 'Published';
      case 'incomplete':
        return 'Incomplete';
      default:
        return 'Pending';
    }
  };

  // Get completion percentage
  const getCompletionPercentage = (offering: CourseOffering): number => {
    if (offering.total_students === 0) return 0;
    return Math.round((offering.validated_grades / offering.total_students) * 100);
  };

  return (
    <Paper elevation={3} sx={{ p: 3 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" gutterBottom>
          Grade Approval
        </Typography>
        <Typography variant="subtitle1" color="textSecondary">
          Review and approve validated grades
        </Typography>
      </Box>

      <Divider sx={{ mb: 3 }} />

      {/* Summary */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Total Courses
              </Typography>
              <Typography variant="h4">{courseOfferings.length}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Ready for Approval
              </Typography>
              <Typography variant="h4" color="info.main">
                {courseOfferings.filter((o) => o.status === 'validated').length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Approved
              </Typography>
              <Typography variant="h4" color="success.main">
                {courseOfferings.filter((o) => o.status === 'approved').length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Published
              </Typography>
              <Typography variant="h4" color="success.dark">
                {courseOfferings.filter((o) => o.status === 'published').length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters and Search */}
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <FormControl sx={{ minWidth: 200 }}>
          <InputLabel>Filter</InputLabel>
          <Select
            value={filter}
            label="Filter"
            onChange={handleFilterChange}
          >
            <MenuItem value="all">All Courses</MenuItem>
            <MenuItem value="pending">Ready for Approval</MenuItem>
            <MenuItem value="approved">Approved</MenuItem>
            <MenuItem value="published">Published</MenuItem>
            <MenuItem value="incomplete">Incomplete</MenuItem>
          </Select>
        </FormControl>

        <TextField
          label="Search"
          variant="outlined"
          size="small"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          sx={{ minWidth: 300 }}
        />
      </Box>

      {/* Course Offerings Table */}
      <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Course</TableCell>
              <TableCell>Lecturer</TableCell>
              <TableCell>Program</TableCell>
              <TableCell align="center">Semester</TableCell>
              <TableCell align="center">Completion</TableCell>
              <TableCell align="center">Status</TableCell>
              <TableCell align="center">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredCourseOfferings.map((offering) => {
              const completionPercentage = getCompletionPercentage(offering);
              
              return (
                <TableRow key={offering.id}>
                  <TableCell>
                    <Typography variant="body2" fontWeight="medium">
                      {offering.course_code}
                    </Typography>
                    <Typography variant="body2">
                      {offering.course_title}
                    </Typography>
                  </TableCell>
                  <TableCell>{offering.lecturer}</TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {offering.program}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {offering.department}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Typography variant="body2">
                      {offering.semester}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {offering.academic_year}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                        <CircularProgress
                          variant="determinate"
                          value={completionPercentage}
                          size={40}
                          thickness={4}
                          sx={{
                            color: 
                              completionPercentage === 100
                                ? theme.palette.success.main
                                : completionPercentage >= 70
                                ? theme.palette.info.main
                                : theme.palette.warning.main,
                          }}
                        />
                        <Box
                          sx={{
                            top: 0,
                            left: 0,
                            bottom: 0,
                            right: 0,
                            position: 'absolute',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Typography
                            variant="caption"
                            component="div"
                            fontWeight="bold"
                          >
                            {completionPercentage}%
                          </Typography>
                        </Box>
                      </Box>
                      <Box sx={{ ml: 1 }}>
                        <Typography variant="caption" display="block">
                          {offering.validated_grades}/{offering.total_students}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell align="center">
                    <Chip
                      label={getStatusLabel(offering.status)}
                      size="small"
                      sx={{
                        bgcolor: getStatusColor(offering.status),
                        color: '#fff',
                      }}
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                      <Tooltip title="View Grades">
                        <IconButton
                          color="primary"
                          onClick={() => onViewGrades(offering.id)}
                          size="small"
                        >
                          <VisibilityIcon />
                        </IconButton>
                      </Tooltip>
                      
                      {offering.status === 'validated' && (
                        <>
                          <Tooltip title="Approve">
                            <IconButton
                              color="success"
                              onClick={() => handleApproveClick(offering.id)}
                              disabled={loading}
                              size="small"
                            >
                              <CheckIcon />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Reject">
                            <IconButton
                              color="error"
                              onClick={() => handleRejectClick(offering.id)}
                              disabled={loading}
                              size="small"
                            >
                              <CloseIcon />
                            </IconButton>
                          </Tooltip>
                        </>
                      )}
                      
                      {offering.status === 'approved' && (
                        <Tooltip title="Publish">
                          <IconButton
                            color="secondary"
                            onClick={() => handlePublish(offering.id)}
                            disabled={loading}
                            size="small"
                          >
                            <SendIcon />
                          </IconButton>
                        </Tooltip>
                      )}
                      
                      {offering.status === 'published' && (
                        <Tooltip title="Published">
                          <VerifiedUserIcon color="success" />
                        </Tooltip>
                      )}
                    </Box>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {filteredCourseOfferings.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 3 }}>
          <Typography variant="body1" color="textSecondary">
            No courses match the selected filter.
          </Typography>
        </Box>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          <AlertTitle>Error</AlertTitle>
          {error}
        </Alert>
      )}

      {/* Approval Dialog */}
      <Dialog open={approvalDialogOpen} onClose={() => setApprovalDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Approve Grades</DialogTitle>
        <DialogContent>
          <Typography variant="body1" paragraph>
            Are you sure you want to approve these grades? This action will mark the grades as approved and ready for publication.
          </Typography>
          <TextField
            margin="dense"
            label="Comments (Optional)"
            fullWidth
            multiline
            rows={4}
            value={approvalComment}
            onChange={(e) => setApprovalComment(e.target.value)}
            placeholder="Add any comments about this approval..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setApprovalDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleSubmitApproval}
            color="success"
            variant="contained"
            startIcon={<CheckCircleIcon />}
          >
            Approve Grades
          </Button>
        </DialogActions>
      </Dialog>

      {/* Rejection Dialog */}
      <Dialog open={rejectionDialogOpen} onClose={() => setRejectionDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Reject Grades</DialogTitle>
        <DialogContent>
          <Typography variant="body1" paragraph>
            Please provide a reason for rejecting these grades. This will be sent back to the quality assurance team for review.
          </Typography>
          <TextField
            autoFocus
            margin="dense"
            label="Reason for Rejection"
            fullWidth
            multiline
            rows={4}
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Explain why these grades are being rejected..."
            required
            error={!rejectionReason.trim()}
            helperText={!rejectionReason.trim() ? "Reason is required" : ""}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectionDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleSubmitRejection}
            color="error"
            variant="contained"
            disabled={!rejectionReason.trim()}
            startIcon={<CancelIcon />}
          >
            Reject Grades
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default GradeApproval;