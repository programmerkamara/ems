import { createTheme } from '@mui/material/styles';

// Define UniMak colors based on the logo and branding
const uniMakColors = {
  primary: {
    main: '#2e3192', // Deep blue from logo
    light: '#5a5db8',
    dark: '#1a1b6d',
    contrastText: '#ffffff',
  },
  secondary: {
    main: '#e31e24', // Red from logo
    light: '#ff5a4f',
    dark: '#a90000',
    contrastText: '#ffffff',
  },
  background: {
    default: '#f5f5f5',
    paper: '#ffffff',
  },
  text: {
    primary: '#333333',
    secondary: '#666666',
  },
  error: {
    main: '#f44336',
  },
  warning: {
    main: '#ff9800',
  },
  info: {
    main: '#2196f3',
  },
  success: {
    main: '#4caf50',
  },
};

// Create a theme instance
const theme = createTheme({
  palette: uniMakColors,
  typography: {
    fontFamily: [
      'Roboto',
      'Arial',
      'sans-serif',
    ].join(','),
    h1: {
      fontSize: '2.5rem',
      fontWeight: 500,
    },
    h2: {
      fontSize: '2rem',
      fontWeight: 500,
    },
    h3: {
      fontSize: '1.75rem',
      fontWeight: 500,
    },
    h4: {
      fontSize: '1.5rem',
      fontWeight: 500,
    },
    h5: {
      fontSize: '1.25rem',
      fontWeight: 500,
    },
    h6: {
      fontSize: '1rem',
      fontWeight: 500,
    },
    button: {
      textTransform: 'none',
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 4,
          textTransform: 'none',
          fontWeight: 500,
        },
        containedPrimary: {
          boxShadow: '0 2px 4px rgba(46, 49, 146, 0.25)',
        },
        containedSecondary: {
          boxShadow: '0 2px 4px rgba(227, 30, 36, 0.25)',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
        },
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          backgroundColor: uniMakColors.primary.light,
          '& .MuiTableCell-head': {
            color: uniMakColors.primary.contrastText,
            fontWeight: 600,
          },
        },
      },
    },
  },
});

export default theme;