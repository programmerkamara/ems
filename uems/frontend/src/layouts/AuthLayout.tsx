import React from 'react';
import { Outlet } from 'react-router-dom';
import { styled } from '@mui/material/styles';
import { Box, Paper, Grid, Typography, Container, useTheme } from '@mui/material';

// Import assets
const logoPath = '/unimak_logo.jpg';
const bgImagePath = '/unimak_bg_image.jpg';

const AuthLayoutRoot = styled(Box)(({ theme }) => ({
  display: 'flex',
  minHeight: '100vh',
  overflow: 'hidden',
  backgroundColor: theme.palette.background.default,
}));

const AuthLayoutBackground = styled(Box)(({ theme }) => ({
  position: 'absolute',
  top: 0,
  left: 0,
  width: '100%',
  height: '100%',
  backgroundImage: `url(${bgImagePath})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  '&::before': {
    content: '""',
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  [theme.breakpoints.down('md')]: {
    display: 'none',
  },
}));

const AuthLayoutContainer = styled(Container)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '100vh',
  zIndex: 1,
  position: 'relative',
}));

const AuthLayoutPaper = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(4),
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  borderRadius: theme.spacing(1),
  boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.1)',
  [theme.breakpoints.up('md')]: {
    padding: theme.spacing(6),
    minWidth: 450,
  },
}));

const Logo = styled('img')(({ theme }) => ({
  height: 80,
  marginBottom: theme.spacing(2),
}));

const AuthLayout: React.FC = () => {
  const theme = useTheme();

  return (
    <AuthLayoutRoot>
      <AuthLayoutBackground />
      <AuthLayoutContainer maxWidth="sm">
        <AuthLayoutPaper elevation={3}>
          <Logo src={logoPath} alt="UniMak Logo" />
          <Typography component="h1" variant="h5" color="primary" gutterBottom>
            UniMak Examination Management System
          </Typography>
          <Box sx={{ width: '100%', mt: 2 }}>
            <Outlet />
          </Box>
        </AuthLayoutPaper>
        <Typography 
          variant="body2" 
          color="white" 
          align="center" 
          sx={{ mt: 4, position: 'relative', zIndex: 1 }}
        >
          © {new Date().getFullYear()} University of Makeni. All rights reserved.
        </Typography>
      </AuthLayoutContainer>
    </AuthLayoutRoot>
  );
};

export default AuthLayout;