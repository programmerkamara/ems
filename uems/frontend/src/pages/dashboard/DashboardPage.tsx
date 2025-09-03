import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Grid,
  Paper,
  Typography,
  Card,
  CardContent,
  CardHeader,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Button,
  CircularProgress,
  useTheme,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  People as PeopleIcon,
  School as SchoolIcon,
  Assignment as AssignmentIcon,
  EventNote as EventNoteIcon,
  Assessment as AssessmentIcon,
  Notifications as NotificationsIcon,
} from '@mui/icons-material';
import { AppDispatch, RootState } from '../../redux/store';
import { fetchCurrentUser } from '../../redux/slices/userSlice';
import { fetchCourseOfferings } from '../../redux/slices/courseSlice';
import { fetchGrades } from '../../redux/slices/gradeSlice';
import { fetchExamTimetables } from '../../redux/slices/examSlice';

// Placeholder chart component
const Chart: React.FC<{ title: string }> = ({ title }) => {
  const theme = useTheme();
  
  return (
    <Box sx={{ height: 300, p: 2 }}>
      <Typography variant="h6" gutterBottom>{title}</Typography>
      <Box
        sx={{
          height: '80%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: theme.palette.background.default,
          borderRadius: 1,
        }}
      >
        <Typography variant="body2" color="text.secondary">
          Chart visualization will be displayed here
        </Typography>
      </Box>
    </Box>
  );
};

// Placeholder stats card component
const StatsCard: React.FC<{
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
}> = ({ title, value, icon, color }) => {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Box
            sx={{
              bgcolor: `${color}.light`,
              color: `${color}.main`,
              p: 1,
              borderRadius: 1,
              mr: 2,
            }}
          >
            {icon}
          </Box>
          <Typography variant="h6" component="div">
            {title}
          </Typography>
        </Box>
        <Typography variant="h4" component="div" sx={{ fontWeight: 'bold' }}>
          {value}
        </Typography>
      </CardContent>
    </Card>
  );
};

const DashboardPage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const theme = useTheme();
  
  const { user, loading: userLoading } = useSelector((state: RootState) => state.user);
  const { courseOfferings, loading: courseLoading } = useSelector((state: RootState) => state.course);
  const { grades, loading: gradeLoading } = useSelector((state: RootState) => state.grade);
  const { examTimetables, loading: examLoading } = useSelector((state: RootState) => state.exam);
  
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalCourses: 0,
    pendingGrades: 0,
    upcomingExams: 0,
  });
  
  useEffect(() => {
    // Fetch user data if not available
    if (!user) {
      dispatch(fetchCurrentUser());
    }
    
    // Fetch dashboard data
    dispatch(fetchCourseOfferings());
    dispatch(fetchGrades());
    dispatch(fetchExamTimetables());
  }, [dispatch, user]);
  
  useEffect(() => {
    // Update stats based on fetched data
    setStats({
      totalStudents: 1250, // Placeholder data
      totalCourses: courseOfferings?.length || 0,
      pendingGrades: grades?.filter(g => !g.is_published)?.length || 0,
      upcomingExams: examTimetables?.filter(t => new Date(t.start_date) > new Date())?.length || 0,
    });
  }, [courseOfferings, grades, examTimetables]);
  
  // Loading state
  const isLoading = userLoading || courseLoading || gradeLoading || examLoading;
  
  // Role-specific content
  const renderRoleSpecificContent = () => {
    if (!user) return null;
    
    switch (user.role) {
      case 'ADMIN':
      case 'CAMPUS_ADMIN':
        return (
          <Grid container spacing={3}>
            <Grid item xs={12} md={8}>
              <Paper sx={{ p: 2, height: '100%' }}>
                <Chart title="System Activity Overview" />
              </Paper>
            </Grid>
            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 2, height: '100%' }}>
                <Typography variant="h6" gutterBottom>
                  System Status
                </Typography>
                <List>
                  <ListItem>
                    <ListItemIcon>
                      <PeopleIcon color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Active Users" 
                      secondary="125 users online" 
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon>
                      <SchoolIcon color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Current Semester" 
                      secondary="2025/2026 - First Semester" 
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon>
                      <AssessmentIcon color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Grade Submissions" 
                      secondary="85% complete" 
                    />
                  </ListItem>
                </List>
              </Paper>
            </Grid>
          </Grid>
        );
        
      case 'LECTURER':
        return (
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 2, height: '100%' }}>
                <Typography variant="h6" gutterBottom>
                  My Courses
                </Typography>
                <List>
                  {courseOfferings?.slice(0, 5)?.map((course, index) => (
                    <ListItem key={index} button onClick={() => navigate(`/course-offerings/${course.id}`)}>
                      <ListItemIcon>
                        <SchoolIcon color="primary" />
                      </ListItemIcon>
                      <ListItemText 
                        primary={course.course_details?.title || 'Course Title'} 
                        secondary={`${course.semester_details?.academic_year || '2025/2026'} - ${course.semester_details?.semester_type || 'First Semester'}`} 
                      />
                    </ListItem>
                  ))}
                  <ListItem>
                    <Button 
                      variant="text" 
                      color="primary" 
                      onClick={() => navigate('/course-offerings')}
                      sx={{ mt: 1 }}
                    >
                      View All Courses
                    </Button>
                  </ListItem>
                </List>
              </Paper>
            </Grid>
            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 2, height: '100%' }}>
                <Typography variant="h6" gutterBottom>
                  Pending Grade Submissions
                </Typography>
                <List>
                  {grades?.filter(g => !g.is_validated)?.slice(0, 5)?.map((grade, index) => (
                    <ListItem key={index} button onClick={() => navigate(`/grades/${grade.id}`)}>
                      <ListItemIcon>
                        <AssignmentIcon color="error" />
                      </ListItemIcon>
                      <ListItemText 
                        primary={grade.enrollment_details?.course_code || 'Course Code'} 
                        secondary={`Due: ${new Date().toLocaleDateString()}`} 
                      />
                    </ListItem>
                  ))}
                  <ListItem>
                    <Button 
                      variant="text" 
                      color="primary" 
                      onClick={() => navigate('/grades')}
                      sx={{ mt: 1 }}
                    >
                      View All Grades
                    </Button>
                  </ListItem>
                </List>
              </Paper>
            </Grid>
          </Grid>
        );
        
      case 'STUDENT':
        return (
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 2, height: '100%' }}>
                <Typography variant="h6" gutterBottom>
                  My Courses
                </Typography>
                <List>
                  {courseOfferings?.slice(0, 5)?.map((course, index) => (
                    <ListItem key={index}>
                      <ListItemIcon>
                        <SchoolIcon color="primary" />
                      </ListItemIcon>
                      <ListItemText 
                        primary={course.course_details?.title || 'Course Title'} 
                        secondary={`${course.semester_details?.academic_year || '2025/2026'} - ${course.semester_details?.semester_type || 'First Semester'}`} 
                      />
                    </ListItem>
                  ))}
                  <ListItem>
                    <Button 
                      variant="text" 
                      color="primary" 
                      onClick={() => navigate('/course-offerings')}
                      sx={{ mt: 1 }}
                    >
                      View All Courses
                    </Button>
                  </ListItem>
                </List>
              </Paper>
            </Grid>
            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 2, height: '100%' }}>
                <Typography variant="h6" gutterBottom>
                  Upcoming Exams
                </Typography>
                <List>
                  {examTimetables?.slice(0, 5)?.map((exam, index) => (
                    <ListItem key={index} button onClick={() => navigate(`/exam-timetables/${exam.id}`)}>
                      <ListItemIcon>
                        <EventNoteIcon color="primary" />
                      </ListItemIcon>
                      <ListItemText 
                        primary={exam.title || 'Exam Title'} 
                        secondary={`Date: ${new Date(exam.start_date).toLocaleDateString()}`} 
                      />
                    </ListItem>
                  ))}
                  <ListItem>
                    <Button 
                      variant="text" 
                      color="primary" 
                      onClick={() => navigate('/exam-timetables')}
                      sx={{ mt: 1 }}
                    >
                      View All Exams
                    </Button>
                  </ListItem>
                </List>
              </Paper>
            </Grid>
          </Grid>
        );
        
      default:
        return (
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Welcome to UniMak Examination Management System
            </Typography>
            <Typography variant="body1">
              Please use the navigation menu to access your available features.
            </Typography>
          </Paper>
        );
    }
  };
  
  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }
  
  return (
    <Box sx={{ flexGrow: 1 }}>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>
      
      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard 
            title="Total Students" 
            value={stats.totalStudents} 
            icon={<PeopleIcon />} 
            color="primary" 
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard 
            title="Active Courses" 
            value={stats.totalCourses} 
            icon={<SchoolIcon />} 
            color="secondary" 
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard 
            title="Pending Grades" 
            value={stats.pendingGrades} 
            icon={<AssignmentIcon />} 
            color="warning" 
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard 
            title="Upcoming Exams" 
            value={stats.upcomingExams} 
            icon={<EventNoteIcon />} 
            color="info" 
          />
        </Grid>
      </Grid>
      
      {/* Notifications */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          <NotificationsIcon color="primary" sx={{ mr: 1 }} />
          <Typography variant="h6">
            Notifications
          </Typography>
        </Box>
        <Divider sx={{ mb: 2 }} />
        <List>
          <ListItem>
            <ListItemIcon>
              <AssignmentIcon color="error" />
            </ListItemIcon>
            <ListItemText 
              primary="Grade submission deadline approaching" 
              secondary="CS101 - Introduction to Computer Science: Due in 2 days" 
            />
          </ListItem>
          <ListItem>
            <ListItemIcon>
              <EventNoteIcon color="primary" />
            </ListItemIcon>
            <ListItemText 
              primary="New exam timetable published" 
              secondary="Final Examination Timetable for 2025/2026 First Semester" 
            />
          </ListItem>
        </List>
      </Paper>
      
      {/* Role-specific content */}
      {renderRoleSpecificContent()}
    </Box>
  );
};

export default DashboardPage;