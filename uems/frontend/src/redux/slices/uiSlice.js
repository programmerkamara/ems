import { createSlice } from '@reduxjs/toolkit';

// Initial state
const initialState = {
  sidebarOpen: true,
  darkMode: false,
  notifications: [],
  activeTab: 'dashboard',
  dialogOpen: false,
  dialogType: null,
  dialogProps: {},
  snackbarOpen: false,
  snackbarMessage: '',
  snackbarSeverity: 'info', // 'success', 'error', 'warning', 'info'
  loading: {
    global: false,
    users: false,
    courses: false,
    grades: false,
    exams: false,
  },
  filters: {
    users: {},
    courses: {},
    grades: {},
    exams: {},
  },
  searchQuery: '',
  breadcrumbs: [],
};

// UI slice
const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    // Sidebar actions
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen: (state, action) => {
      state.sidebarOpen = action.payload;
    },
    
    // Theme actions
    toggleDarkMode: (state) => {
      state.darkMode = !state.darkMode;
    },
    setDarkMode: (state, action) => {
      state.darkMode = action.payload;
    },
    
    // Notification actions
    addNotification: (state, action) => {
      state.notifications.push({
        id: Date.now(),
        read: false,
        timestamp: new Date().toISOString(),
        ...action.payload,
      });
    },
    markNotificationAsRead: (state, action) => {
      const notification = state.notifications.find(n => n.id === action.payload);
      if (notification) {
        notification.read = true;
      }
    },
    markAllNotificationsAsRead: (state) => {
      state.notifications.forEach(notification => {
        notification.read = true;
      });
    },
    clearNotifications: (state) => {
      state.notifications = [];
    },
    
    // Tab actions
    setActiveTab: (state, action) => {
      state.activeTab = action.payload;
    },
    
    // Dialog actions
    openDialog: (state, action) => {
      state.dialogOpen = true;
      state.dialogType = action.payload.type;
      state.dialogProps = action.payload.props || {};
    },
    closeDialog: (state) => {
      state.dialogOpen = false;
      state.dialogType = null;
      state.dialogProps = {};
    },
    
    // Snackbar actions
    showSnackbar: (state, action) => {
      state.snackbarOpen = true;
      state.snackbarMessage = action.payload.message;
      state.snackbarSeverity = action.payload.severity || 'info';
    },
    hideSnackbar: (state) => {
      state.snackbarOpen = false;
    },
    
    // Loading actions
    setLoading: (state, action) => {
      const { key, value } = action.payload;
      if (key in state.loading) {
        state.loading[key] = value;
      }
    },
    
    // Filter actions
    setFilter: (state, action) => {
      const { section, filters } = action.payload;
      if (section in state.filters) {
        state.filters[section] = { ...state.filters[section], ...filters };
      }
    },
    clearFilters: (state, action) => {
      const section = action.payload;
      if (section in state.filters) {
        state.filters[section] = {};
      }
    },
    clearAllFilters: (state) => {
      Object.keys(state.filters).forEach(key => {
        state.filters[key] = {};
      });
    },
    
    // Search actions
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
    clearSearchQuery: (state) => {
      state.searchQuery = '';
    },
    
    // Breadcrumb actions
    setBreadcrumbs: (state, action) => {
      state.breadcrumbs = action.payload;
    },
    clearBreadcrumbs: (state) => {
      state.breadcrumbs = [];
    },
  },
});

export const {
  toggleSidebar,
  setSidebarOpen,
  toggleDarkMode,
  setDarkMode,
  addNotification,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  clearNotifications,
  setActiveTab,
  openDialog,
  closeDialog,
  showSnackbar,
  hideSnackbar,
  setLoading,
  setFilter,
  clearFilters,
  clearAllFilters,
  setSearchQuery,
  clearSearchQuery,
  setBreadcrumbs,
  clearBreadcrumbs,
} = uiSlice.actions;

export default uiSlice.reducer;