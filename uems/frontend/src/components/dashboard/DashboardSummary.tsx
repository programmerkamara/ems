import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Grid,
  Typography,
  Paper,
  Divider,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Button,
  useTheme,
  Skeleton,
  CircularProgress,
  Alert,
} from '@mui/material';
import {
  Assessment as AssessmentIcon,
  School as SchoolIcon,
  Event as EventIcon,
  Person as PersonIcon,
  Notifications as NotificationsIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  ArrowForward as ArrowForwardIcon,
  Dashboard as DashboardIcon,
  MenuBook as MenuBookIcon,
  Description as DescriptionIcon,
  People as PeopleIcon,
  Settings as SettingsIcon,
  BarChart as BarChartIcon,
  CloudUpload as CloudUploadIcon,
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title } from 'chart.js';
import { Pie, Bar } from 'react-chartjs-2';
import { useSelector } from 'react-redux';
import mockDataService from '../../utils/mockDataService';
import { useFetch } from '../../hooks/useFetch';

// Register ChartJS components
ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
  subtitle?: string;
  progress?: number;
  loading?: boolean;
}

interface NotificationItem {
  id: string | number;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  date: string;
  link?: string;
}

interface ActionItem {
  id: string | number;
  title: string;
  description: string;
  icon: React.ReactNode;
  link: string;
  color?: string;
}

interface DashboardSummaryProps {
  role: string;
  userName: string;
}

// Stat Card Component
const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon,
  color,
  subtitle,
  progress,
  loading = false,
}) => {
  const theme = useTheme();
  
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
        
        {loading ? (
          <Skeleton variant="rectangular" width="60%" height={40} animation="wave" />
        ) : (
          <Typography variant="h4" component="div" sx={{ fontWeight: 'bold' }}>
            {value}
          </Typography>
        )}
        
        {subtitle && (
          loading ? (
            <Skeleton variant="text" width="80%" height={20} animation="wave" sx={{ mt: 1 }} />
          ) : (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {subtitle}
            </Typography>
          )
        )}
        
        {progress !== undefined && (
          <Box sx={{ mt: 2 }}>
            {loading ? (
              <Skeleton variant="rectangular" width="100%" height={8} animation="wave" />
            ) : (
              <LinearProgress
                variant="determinate"
                value={progress}
                sx={{
                  height: 8,
                  borderRadius: 4,
                  bgcolor: theme.palette.grey[200],
                  '& .MuiLinearProgress-bar': {
                    borderRadius: 4,
                    bgcolor: `${color}.main`,
                  },
                }}
              />
            )}
            
            {loading ? (
              <Skeleton variant="text" width="40%" height={20} animation="wave" sx={{ mt: 0.5 }} />
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {progress}% Complete
              </Typography>
            )}
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

// Map icon string to component
const getIconComponent = (iconName: string) => {
  switch (iconName) {
    case 'AssessmentIcon':
      return <AssessmentIcon />;
    case 'SchoolIcon':
      return <SchoolIcon />;
    case 'EventIcon':
      return <EventIcon />;
    case 'PersonIcon':
      return <PersonIcon />;
    case 'PeopleIcon':
      return <PeopleIcon />;
    case 'DashboardIcon':
      return <DashboardIcon />;
    case 'MenuBookIcon':
      return <MenuBookIcon />;
    case 'DescriptionIcon':
      return <DescriptionIcon />;
    case 'SettingsIcon':
      return <SettingsIcon />;
    case 'BarChartIcon':
      return <BarChartIcon />;
    case 'CloudUploadIcon':
      return <CloudUploadIcon />;
    default:
      return <AssessmentIcon />;
  }
};

/**
 * Dashboard summary component displaying key metrics and actions
 */
const DashboardSummary: React.FC<DashboardSummaryProps> = ({
  role,
  userName,
}) => {
  const theme = useTheme();
  const [isOffline, setIsOffline] = useState<boolean>(!navigator.onLine);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  
  // Get auth state from Redux
  const { token, user } = useSelector((state: any) => state.auth);
  
  // Fetch dashboard data from API
  const { data, loading: fetchLoading, error, isOffline: dataOffline } = useFetch({
    url: '/api/dashboard',
    dependencies: [role],
    autoFetch: navigator.onLine, // Only fetch if online
  });
  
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
  
  // Set dashboard data
  useEffect(() => {
    if (data && !isOffline) {
      // Use API data when online
      setDashboardData(data);
      setLoading(false);
    } else if (isOffline || error) {
      // Use mock data when offline or on error
      const mockData = mockDataService.getDashboardData(role);
      setDashboardData(mockData);
      setLoading(false);
    }
  }, [data, isOffline, error, role]);
  
  // Show loading state
  if (loading || !dashboardData) {
    return (
      <Box sx={{ flexGrow: 1 }}>
        <Paper sx={{ p: 3, mb: 3 }}>
          <Skeleton variant="text" width="50%" height={40} animation="wave" />
          <Skeleton variant="text" width="30%" height={24} animation="wave" />
        </Paper>
        
        <Grid container spacing={3} sx={{ mb: 3 }}>
          {[1, 2, 3, 4].map((item) => (
            <Grid item xs={12} sm={6} md={3} key={item}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Skeleton variant="rectangular" width={40} height={40} animation="wave" sx={{ mr: 2 }} />
                    <Skeleton variant="text" width="60%" height={24} animation="wave" />
                  </Box>
                  <Skeleton variant="rectangular" width="40%" height={40} animation="wave" />
                  <Skeleton variant="text" width="80%" height={20} animation="wave" sx={{ mt: 1 }} />
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
        
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Paper sx={{ height: '100%', p: 2 }}>
              <Skeleton variant="text" width="40%" height={32} animation="wave" />
              <Divider sx={{ my: 1 }} />
              {[1, 2, 3].map((item) => (
                <Box key={item} sx={{ py: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Skeleton variant="circular" width={40} height={40} animation="wave" sx={{ mr: 2 }} />
                    <Box sx={{ width: '100%' }}>
                      <Skeleton variant="text" width="60%" height={24} animation="wave" />
                      <Skeleton variant="text" width="80%" height={20} animation="wave" />
                    </Box>
                  </Box>
                  <Divider sx={{ mt: 2 }} />
                </Box>
              ))}
            </Paper>
          </Grid>
          <Grid item xs={12} md={6}>
            <Paper sx={{ height: '100%', p: 2 }}>
              <Skeleton variant="text" width="40%" height={32} animation="wave" />
              <Divider sx={{ my: 1 }} />
              {[1, 2, 3].map((item) => (
                <Box key={item} sx={{ py: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Skeleton variant="circular" width={40} height={40} animation="wave" sx={{ mr: 2 }} />
                    <Box sx={{ width: '100%' }}>
                      <Skeleton variant="text" width="60%" height={24} animation="wave" />
                      <Skeleton variant="text" width="80%" height={20} animation="wave" />
                    </Box>
                  </Box>
                  <Divider sx={{ mt: 2 }} />
                </Box>
              ))}
            </Paper>
          </Grid>
        </Grid>
      </Box>
    );
  }
  
  // Extract data
  const { stats, notifications, actions, recentActivity = [] } = dashboardData;
  
  // Calculate grade completion percentage
  const gradeCompletionPercentage =
    stats.totalGrades && stats.totalGrades > 0
      ? Math.round((stats.completedGrades || 0) / stats.totalGrades * 100)
      : 0;
  
  // Get notification icon based on type
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircleIcon color="success" />;
      case 'warning':
        return <WarningIcon color="warning" />;
      case 'error':
        return <ErrorIcon color="error" />;
      default:
        return <NotificationsIcon color="info" />;
    }
  };
  
  // Prepare chart data for grade status
  const gradeStatusData = {
    labels: ['Completed', 'Pending'],
    datasets: [
      {
        data: [stats.completedGrades || 0, stats.pendingGrades || 0],
        backgroundColor: [
          theme.palette.success.main,
          theme.palette.warning.main,
        ],
        borderColor: [
          theme.palette.success.dark,
          theme.palette.warning.dark,
        ],
        borderWidth: 1,
      },
    ],
  };
  
  // Prepare chart data for upcoming exams by day
  const examsByDayData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    datasets: [
      {
        label: 'Upcoming Exams',
        data: [2, 3, 1, 5, 4], // Mock data for exams by day
        backgroundColor: theme.palette.primary.main,
        borderColor: theme.palette.primary.dark,
        borderWidth: 1,
      },
    ],
  };
  
  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Offline Alert */}
      {isOffline && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          You are currently offline. Showing cached dashboard data.
        </Alert>
      )}
      
      {/* Welcome Message */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h4" gutterBottom>
          Welcome, {userName}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {role === 'ADMIN' && 'University Admin Dashboard'}
          {role === 'CAMPUS_ADMIN' && 'Campus Admin Dashboard'}
          {role === 'LECTURER' && 'Lecturer Dashboard'}
          {role === 'DATA_ENTRY' && 'Data Entry Officer Dashboard'}
          {role === 'QA' && 'Quality Assurance Dashboard'}
          {role === 'DEAN' && 'Dean / Head of Department Dashboard'}
          {role === 'STUDENT' && 'Student Dashboard'}
          {role === 'EXTERNAL' && 'External Verifier Dashboard'}
        </Typography>
      </Paper>
      
      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        {role !== 'STUDENT' && (
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Students"
              value={stats.totalStudents || 0}
              icon={<PersonIcon />}
              color="primary"
              loading={loading}
            />
          </Grid>
        )}
        
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Courses"
            value={stats.totalCourses || 0}
            icon={<SchoolIcon />}
            color="secondary"
            loading={loading}
          />
        </Grid>
        
        {(role === 'LECTURER' || role === 'DATA_ENTRY' || role === 'QA' || role === 'DEAN' || role === 'ADMIN') && (
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Pending Grades"
              value={stats.pendingGrades || 0}
              icon={<AssessmentIcon />}
              color="warning"
              subtitle={`${stats.completedGrades || 0} of ${stats.totalGrades || 0} grades completed`}
              progress={gradeCompletionPercentage}
              loading={loading}
            />
          </Grid>
        )}
        
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Upcoming Exams"
            value={stats.upcomingExams || 0}
            icon={<EventIcon />}
            color="info"
            loading={loading}
          />
        </Grid>
      </Grid>
      
      {/* Charts and Data Visualization */}
      {(role === 'LECTURER' || role === 'DATA_ENTRY' || role === 'QA' || role === 'DEAN' || role === 'ADMIN') && (
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 2, height: '100%' }}>
              <Typography variant="h6" gutterBottom>
                Grade Status
              </Typography>
              <Box sx={{ height: 250, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <Pie data={gradeStatusData} options={{ maintainAspectRatio: false }} />
              </Box>
            </Paper>
          </Grid>
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 2, height: '100%' }}>
              <Typography variant="h6" gutterBottom>
                Upcoming Exams by Day
              </Typography>
              <Box sx={{ height: 250, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <Bar 
                  data={examsByDayData} 
                  options={{ 
                    maintainAspectRatio: false,
                    scales: {
                      y: {
                        beginAtZero: true,
                        ticks: {
                          precision: 0
                        }
                      }
                    }
                  }} 
                />
              </Box>
            </Paper>
          </Grid>
        </Grid>
      )}
      
      {/* Quick Actions and Notifications */}
      <Grid container spacing={3}>
        {/* Quick Actions */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ height: '100%' }}>
            <Box sx={{ p: 2, bgcolor: theme.palette.primary.main, color: 'white' }}>
              <Typography variant="h6">Quick Actions</Typography>
            </Box>
            <Divider />
            <List sx={{ p: 0 }}>
              {actions.map((action) => (
                <React.Fragment key={action.id}>
                  <ListItem
                    component={RouterLink}
                    to={action.link}
                    sx={{
                      py: 2,
                      '&:hover': {
                        bgcolor: theme.palette.action.hover,
                      },
                    }}
                  >
                    <ListItemIcon sx={{ color: action.color || 'primary.main' }}>
                      {typeof action.icon === 'string' ? getIconComponent(action.icon) : action.icon}
                    </ListItemIcon>
                    <ListItemText
                      primary={action.title}
                      secondary={action.description}
                      primaryTypographyProps={{ fontWeight: 'medium' }}
                    />
                    <ArrowForwardIcon color="action" />
                  </ListItem>
                  <Divider />
                </React.Fragment>
              ))}
            </List>
          </Paper>
        </Grid>
        
        {/* Notifications */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ height: '100%' }}>
            <Box sx={{ p: 2, bgcolor: theme.palette.secondary.main, color: 'white' }}>
              <Typography variant="h6">Notifications</Typography>
            </Box>
            <Divider />
            {notifications.length > 0 ? (
              <List sx={{ p: 0 }}>
                {notifications.map((notification) => (
                  <React.Fragment key={notification.id}>
                    <ListItem
                      component={notification.link ? RouterLink : 'li'}
                      to={notification.link}
                      sx={{
                        py: 2,
                        '&:hover': {
                          bgcolor: theme.palette.action.hover,
                        },
                      }}
                    >
                      <ListItemIcon>
                        {getNotificationIcon(notification.type)}
                      </ListItemIcon>
                      <ListItemText
                        primary={notification.title}
                        secondary={
                          <>
                            {notification.message}
                            <Typography
                              component="span"
                              variant="body2"
                              color="text.secondary"
                              sx={{ display: 'block', mt: 0.5 }}
                            >
                              {notification.date}
                            </Typography>
                          </>
                        }
                        primaryTypographyProps={{ fontWeight: 'medium' }}
                      />
                    </ListItem>
                    <Divider />
                  </React.Fragment>
                ))}
              </List>
            ) : (
              <Box sx={{ p: 3, textAlign: 'center' }}>
                <Typography color="textSecondary">No new notifications</Typography>
              </Box>
            )}
            {notifications.length > 0 && (
              <Box sx={{ p: 2, textAlign: 'center' }}>
                <Button
                  component={RouterLink}
                  to="/notifications"
                  color="secondary"
                  endIcon={<ArrowForwardIcon />}
                >
                  View All Notifications
                </Button>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>
      
      {/* Recent Activity */}
      {recentActivity && recentActivity.length > 0 && (
        <Paper sx={{ mt: 3 }}>
          <Box sx={{ p: 2, bgcolor: theme.palette.grey[100] }}>
            <Typography variant="h6">Recent Activity</Typography>
          </Box>
          <Divider />
          <List sx={{ p: 0 }}>
            {recentActivity.map((activity) => (
              <React.Fragment key={activity.id}>
                <ListItem sx={{ py: 2 }}>
                  <ListItemText
                    primary={activity.action}
                    secondary={
                      <>
                        {activity.details}
                        <Typography
                          component="span"
                          variant="body2"
                          color="text.secondary"
                          sx={{ display: 'block', mt: 0.5 }}
                        >
                          {activity.date}
                        </Typography>
                      </>
                    }
                    primaryTypographyProps={{ fontWeight: 'medium' }}
                  />
                </ListItem>
                <Divider />
              </React.Fragment>
            ))}
          </List>
          <Box sx={{ p: 2, textAlign: 'center' }}>
            <Button
              component={RouterLink}
              to="/activity"
              color="primary"
              endIcon={<ArrowForwardIcon />}
            >
              View All Activity
            </Button>
          </Box>
        </Paper>
      )}
    </Box>
  );
};

export default DashboardSummary;