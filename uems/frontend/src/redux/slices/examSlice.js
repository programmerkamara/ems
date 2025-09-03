import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// API base URL
const API_URL = '/api';

// Async thunks for exam timetables
export const fetchExamTimetables = createAsyncThunk(
  'exam/fetchExamTimetables',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/exam-timetables/`, { params });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to fetch exam timetables' });
    }
  }
);

export const fetchExamTimetableById = createAsyncThunk(
  'exam/fetchExamTimetableById',
  async (timetableId, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/exam-timetables/${timetableId}/`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to fetch exam timetable' });
    }
  }
);

export const createExamTimetable = createAsyncThunk(
  'exam/createExamTimetable',
  async (timetableData, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/exam-timetables/`, timetableData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to create exam timetable' });
    }
  }
);

export const updateExamTimetable = createAsyncThunk(
  'exam/updateExamTimetable',
  async ({ timetableId, timetableData }, { rejectWithValue }) => {
    try {
      const response = await axios.patch(`${API_URL}/exam-timetables/${timetableId}/`, timetableData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to update exam timetable' });
    }
  }
);

export const deleteExamTimetable = createAsyncThunk(
  'exam/deleteExamTimetable',
  async (timetableId, { rejectWithValue }) => {
    try {
      await axios.delete(`${API_URL}/exam-timetables/${timetableId}/`);
      return timetableId;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to delete exam timetable' });
    }
  }
);

export const publishExamTimetable = createAsyncThunk(
  'exam/publishExamTimetable',
  async (timetableId, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/exam-timetables/${timetableId}/publish/`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to publish exam timetable' });
    }
  }
);

// Async thunks for exam sessions
export const fetchExamSessions = createAsyncThunk(
  'exam/fetchExamSessions',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/exam-sessions/`, { params });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to fetch exam sessions' });
    }
  }
);

export const fetchExamSessionById = createAsyncThunk(
  'exam/fetchExamSessionById',
  async (sessionId, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/exam-sessions/${sessionId}/`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to fetch exam session' });
    }
  }
);

export const createExamSession = createAsyncThunk(
  'exam/createExamSession',
  async (sessionData, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/exam-sessions/`, sessionData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to create exam session' });
    }
  }
);

export const updateExamSession = createAsyncThunk(
  'exam/updateExamSession',
  async ({ sessionId, sessionData }, { rejectWithValue }) => {
    try {
      const response = await axios.patch(`${API_URL}/exam-sessions/${sessionId}/`, sessionData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to update exam session' });
    }
  }
);

export const deleteExamSession = createAsyncThunk(
  'exam/deleteExamSession',
  async (sessionId, { rejectWithValue }) => {
    try {
      await axios.delete(`${API_URL}/exam-sessions/${sessionId}/`);
      return sessionId;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to delete exam session' });
    }
  }
);

// Initial state
const initialState = {
  examTimetables: [],
  selectedExamTimetable: null,
  examSessions: [],
  selectedExamSession: null,
  loading: false,
  error: null,
  success: false,
  pagination: {
    count: 0,
    next: null,
    previous: null,
  },
};

// Exam slice
const examSlice = createSlice({
  name: 'exam',
  initialState,
  reducers: {
    clearExamError: (state) => {
      state.error = null;
    },
    clearExamSuccess: (state) => {
      state.success = false;
    },
    setSelectedExamTimetable: (state, action) => {
      state.selectedExamTimetable = action.payload;
    },
    clearSelectedExamTimetable: (state) => {
      state.selectedExamTimetable = null;
    },
    setSelectedExamSession: (state, action) => {
      state.selectedExamSession = action.payload;
    },
    clearSelectedExamSession: (state) => {
      state.selectedExamSession = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Exam Timetables
      .addCase(fetchExamTimetables.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchExamTimetables.fulfilled, (state, action) => {
        state.loading = false;
        state.examTimetables = action.payload.results || action.payload;
        
        // Handle pagination if available
        if (action.payload.count !== undefined) {
          state.pagination = {
            count: action.payload.count,
            next: action.payload.next,
            previous: action.payload.previous,
          };
        }
      })
      .addCase(fetchExamTimetables.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to fetch exam timetables' };
      })
      
      // Fetch Exam Timetable By ID
      .addCase(fetchExamTimetableById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchExamTimetableById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedExamTimetable = action.payload;
      })
      .addCase(fetchExamTimetableById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to fetch exam timetable' };
      })
      
      // Create Exam Timetable
      .addCase(createExamTimetable.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createExamTimetable.fulfilled, (state, action) => {
        state.loading = false;
        state.examTimetables.push(action.payload);
        state.success = true;
      })
      .addCase(createExamTimetable.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to create exam timetable' };
        state.success = false;
      })
      
      // Update Exam Timetable
      .addCase(updateExamTimetable.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(updateExamTimetable.fulfilled, (state, action) => {
        state.loading = false;
        
        // Update in examTimetables array
        const index = state.examTimetables.findIndex(timetable => timetable.id === action.payload.id);
        if (index !== -1) {
          state.examTimetables[index] = action.payload;
        }
        
        // Update selected exam timetable if it's the same
        if (state.selectedExamTimetable && state.selectedExamTimetable.id === action.payload.id) {
          state.selectedExamTimetable = action.payload;
        }
        
        state.success = true;
      })
      .addCase(updateExamTimetable.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to update exam timetable' };
        state.success = false;
      })
      
      // Delete Exam Timetable
      .addCase(deleteExamTimetable.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(deleteExamTimetable.fulfilled, (state, action) => {
        state.loading = false;
        state.examTimetables = state.examTimetables.filter(timetable => timetable.id !== action.payload);
        
        // Clear selected exam timetable if it's the same
        if (state.selectedExamTimetable && state.selectedExamTimetable.id === action.payload) {
          state.selectedExamTimetable = null;
        }
        
        state.success = true;
      })
      .addCase(deleteExamTimetable.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to delete exam timetable' };
        state.success = false;
      })
      
      // Publish Exam Timetable
      .addCase(publishExamTimetable.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(publishExamTimetable.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(publishExamTimetable.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to publish exam timetable' };
        state.success = false;
      })
      
      // Fetch Exam Sessions
      .addCase(fetchExamSessions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchExamSessions.fulfilled, (state, action) => {
        state.loading = false;
        state.examSessions = action.payload.results || action.payload;
        
        // Handle pagination if available
        if (action.payload.count !== undefined) {
          state.pagination = {
            count: action.payload.count,
            next: action.payload.next,
            previous: action.payload.previous,
          };
        }
      })
      .addCase(fetchExamSessions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to fetch exam sessions' };
      })
      
      // Fetch Exam Session By ID
      .addCase(fetchExamSessionById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchExamSessionById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedExamSession = action.payload;
      })
      .addCase(fetchExamSessionById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to fetch exam session' };
      })
      
      // Create Exam Session
      .addCase(createExamSession.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createExamSession.fulfilled, (state, action) => {
        state.loading = false;
        state.examSessions.push(action.payload);
        state.success = true;
      })
      .addCase(createExamSession.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to create exam session' };
        state.success = false;
      })
      
      // Update Exam Session
      .addCase(updateExamSession.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(updateExamSession.fulfilled, (state, action) => {
        state.loading = false;
        
        // Update in examSessions array
        const index = state.examSessions.findIndex(session => session.id === action.payload.id);
        if (index !== -1) {
          state.examSessions[index] = action.payload;
        }
        
        // Update selected exam session if it's the same
        if (state.selectedExamSession && state.selectedExamSession.id === action.payload.id) {
          state.selectedExamSession = action.payload;
        }
        
        state.success = true;
      })
      .addCase(updateExamSession.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to update exam session' };
        state.success = false;
      })
      
      // Delete Exam Session
      .addCase(deleteExamSession.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(deleteExamSession.fulfilled, (state, action) => {
        state.loading = false;
        state.examSessions = state.examSessions.filter(session => session.id !== action.payload);
        
        // Clear selected exam session if it's the same
        if (state.selectedExamSession && state.selectedExamSession.id === action.payload) {
          state.selectedExamSession = null;
        }
        
        state.success = true;
      })
      .addCase(deleteExamSession.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to delete exam session' };
        state.success = false;
      });
  },
});

export const {
  clearExamError,
  clearExamSuccess,
  setSelectedExamTimetable,
  clearSelectedExamTimetable,
  setSelectedExamSession,
  clearSelectedExamSession,
} = examSlice.actions;

export default examSlice.reducer;