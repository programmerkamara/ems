import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { useSelector } from 'react-redux';
import theme from './theme';

// Common components
import GlobalSnackbar from './components/common/GlobalSnackbar';
import DialogManager from './components/common/DialogManager';
import LoadingOverlay from './components/common/LoadingOverlay';
import OfflineIndicator from './components/common/OfflineIndicator';
import NetworkStatus from './components/common/NetworkStatus';

// Placeholder for actual components
const MainLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="main-layout">{children}</div>
);

const AuthLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="auth-layout">{children}</div>
);

// Auth pages
const LoginPage = () => <h1>Login Page</h1>;
const TwoFactorAuthPage = () => <h1>Two Factor Auth Page</h1>;
const ForgotPasswordPage = () => <h1>Forgot Password Page</h1>;
const ResetPasswordPage = () => <h1>Reset Password Page</h1>;

// Dashboard page
const DashboardPage = () => <h1>Dashboard Page</h1>;

// Error pages
const NotFoundPage = () => <h1>Not Found Page</h1>;

// Placeholder for protected route
const ProtectedRoute: React.FC<{ 
  isAuthenticated: boolean;
  children: React.ReactNode;
}> = ({ isAuthenticated, children }) => {
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const App: React.FC = () => {
  // Placeholder for Redux state
  const isAuthenticated = false;
  const loading = false;
  
  if (loading) {
    return <LoadingOverlay />;
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        {/* Global components */}
        <GlobalSnackbar />
        <DialogManager />
        <OfflineIndicator />
        <NetworkStatus />
        
        <Routes>
          {/* Auth Routes */}
          <Route path="/login" element={
            <AuthLayout>
              <LoginPage />
            </AuthLayout>
          } />
          <Route path="/two-factor" element={
            <AuthLayout>
              <TwoFactorAuthPage />
            </AuthLayout>
          } />
          <Route path="/forgot-password" element={
            <AuthLayout>
              <ForgotPasswordPage />
            </AuthLayout>
          } />
          <Route path="/reset-password/:token" element={
            <AuthLayout>
              <ResetPasswordPage />
            </AuthLayout>
          } />

          {/* Protected Routes */}
          <Route path="/dashboard" element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <MainLayout>
                <DashboardPage />
              </MainLayout>
            </ProtectedRoute>
          } />
          
          {/* Redirect to dashboard if authenticated, otherwise to login */}
          <Route path="/" element={
            isAuthenticated ? 
            <Navigate to="/dashboard" replace /> : 
            <Navigate to="/login" replace />
          } />
          
          {/* Catch all route */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Router>
    </ThemeProvider>
  );
};

export default App;