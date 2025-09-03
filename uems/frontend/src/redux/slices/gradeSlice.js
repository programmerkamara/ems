import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// API base URL
const API_URL = '/api';

// Async thunks for grades
export const fetchGrades = createAsyncThunk(
  'grade/fetchGrades',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/grades/`, { params });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to fetch grades' });
    }
  }
);

export const fetchGradeById = createAsyncThunk(
  'grade/fetchGradeById',
  async (gradeId, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/grades/${gradeId}/`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to fetch grade' });
    }
  }
);

export const submitCAGrades = createAsyncThunk(
  'grade/submitCAGrades',
  async (gradesData, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/grades/submit_ca_grades/`, gradesData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to submit CA grades' });
    }
  }
);

export const submitExamGrades = createAsyncThunk(
  'grade/submitExamGrades',
  async (gradesData, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/grades/submit_exam_grades/`, gradesData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to submit exam grades' });
    }
  }
);

export const submitSpecialGrades = createAsyncThunk(
  'grade/submitSpecialGrades',
  async (gradesData, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/grades/submit_special_grades/`, gradesData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to submit special grades' });
    }
  }
);

export const validateGrade = createAsyncThunk(
  'grade/validateGrade',
  async ({ gradeId, isValidated }, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/grades/${gradeId}/validate/`, { is_validated: isValidated });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to validate grade' });
    }
  }
);

export const approveGrade = createAsyncThunk(
  'grade/approveGrade',
  async ({ gradeId, isApproved }, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/grades/${gradeId}/approve/`, { is_approved: isApproved });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to approve grade' });
    }
  }
);

export const publishGrade = createAsyncThunk(
  'grade/publishGrade',
  async ({ gradeId, isPublished }, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/grades/${gradeId}/publish/`, { is_published: isPublished });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to publish grade' });
    }
  }
);

export const bulkValidateGrades = createAsyncThunk(
  'grade/bulkValidateGrades',
  async (courseOfferingId, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/grades/bulk_validate/`, { course_offering_id: courseOfferingId });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to bulk validate grades' });
    }
  }
);

export const bulkApproveGrades = createAsyncThunk(
  'grade/bulkApproveGrades',
  async (courseOfferingId, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/grades/bulk_approve/`, { course_offering_id: courseOfferingId });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to bulk approve grades' });
    }
  }
);

export const bulkPublishGrades = createAsyncThunk(
  'grade/bulkPublishGrades',
  async (courseOfferingId, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/grades/bulk_publish/`, { course_offering_id: courseOfferingId });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to bulk publish grades' });
    }
  }
);

// Async thunks for grade change requests
export const fetchGradeChangeRequests = createAsyncThunk(
  'grade/fetchGradeChangeRequests',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/grade-change-requests/`, { params });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to fetch grade change requests' });
    }
  }
);

export const fetchGradeChangeRequestById = createAsyncThunk(
  'grade/fetchGradeChangeRequestById',
  async (requestId, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/grade-change-requests/${requestId}/`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to fetch grade change request' });
    }
  }
);

export const createGradeChangeRequest = createAsyncThunk(
  'grade/createGradeChangeRequest',
  async (requestData, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/grade-change-requests/`, requestData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to create grade change request' });
    }
  }
);

export const reviewGradeChangeRequest = createAsyncThunk(
  'grade/reviewGradeChangeRequest',
  async ({ requestId, reviewData }, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/grade-change-requests/${requestId}/review/`, reviewData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to review grade change request' });
    }
  }
);

// Async thunks for semester results
export const fetchSemesterResults = createAsyncThunk(
  'grade/fetchSemesterResults',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/semester-results/`, { params });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to fetch semester results' });
    }
  }
);

export const generateSemesterResults = createAsyncThunk(
  'grade/generateSemesterResults',
  async ({ semesterId, programId }, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/semester-results/generate/`, {
        semester_id: semesterId,
        program_id: programId,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to generate semester results' });
    }
  }
);

export const publishSemesterResults = createAsyncThunk(
  'grade/publishSemesterResults',
  async ({ semesterId, programId }, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/semester-results/publish/`, {
        semester_id: semesterId,
        program_id: programId,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to publish semester results' });
    }
  }
);

// Async thunks for result verification
export const verifyResult = createAsyncThunk(
  'grade/verifyResult',
  async (verificationCode, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/result-verifications/`, { verification_code: verificationCode });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to verify result' });
    }
  }
);

// Initial state
const initialState = {
  grades: [],
  selectedGrade: null,
  gradeChangeRequests: [],
  selectedGradeChangeRequest: null,
  semesterResults: [],
  verificationResult: null,
  loading: false,
  error: null,
  success: false,
  pagination: {
    count: 0,
    next: null,
    previous: null,
  },
};

// Grade slice
const gradeSlice = createSlice({
  name: 'grade',
  initialState,
  reducers: {
    clearGradeError: (state) => {
      state.error = null;
    },
    clearGradeSuccess: (state) => {
      state.success = false;
    },
    setSelectedGrade: (state, action) => {
      state.selectedGrade = action.payload;
    },
    clearSelectedGrade: (state) => {
      state.selectedGrade = null;
    },
    setSelectedGradeChangeRequest: (state, action) => {
      state.selectedGradeChangeRequest = action.payload;
    },
    clearSelectedGradeChangeRequest: (state) => {
      state.selectedGradeChangeRequest = null;
    },
    clearVerificationResult: (state) => {
      state.verificationResult = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Grades
      .addCase(fetchGrades.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchGrades.fulfilled, (state, action) => {
        state.loading = false;
        state.grades = action.payload.results || action.payload;
        
        // Handle pagination if available
        if (action.payload.count !== undefined) {
          state.pagination = {
            count: action.payload.count,
            next: action.payload.next,
            previous: action.payload.previous,
          };
        }
      })
      .addCase(fetchGrades.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to fetch grades' };
      })
      
      // Fetch Grade By ID
      .addCase(fetchGradeById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchGradeById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedGrade = action.payload;
      })
      .addCase(fetchGradeById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to fetch grade' };
      })
      
      // Submit CA Grades
      .addCase(submitCAGrades.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(submitCAGrades.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(submitCAGrades.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to submit CA grades' };
        state.success = false;
      })
      
      // Submit Exam Grades
      .addCase(submitExamGrades.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(submitExamGrades.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(submitExamGrades.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to submit exam grades' };
        state.success = false;
      })
      
      // Submit Special Grades
      .addCase(submitSpecialGrades.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(submitSpecialGrades.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(submitSpecialGrades.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to submit special grades' };
        state.success = false;
      })
      
      // Validate Grade
      .addCase(validateGrade.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(validateGrade.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(validateGrade.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to validate grade' };
        state.success = false;
      })
      
      // Approve Grade
      .addCase(approveGrade.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(approveGrade.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(approveGrade.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to approve grade' };
        state.success = false;
      })
      
      // Publish Grade
      .addCase(publishGrade.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(publishGrade.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(publishGrade.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to publish grade' };
        state.success = false;
      })
      
      // Bulk Validate Grades
      .addCase(bulkValidateGrades.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(bulkValidateGrades.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(bulkValidateGrades.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to bulk validate grades' };
        state.success = false;
      })
      
      // Bulk Approve Grades
      .addCase(bulkApproveGrades.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(bulkApproveGrades.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(bulkApproveGrades.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to bulk approve grades' };
        state.success = false;
      })
      
      // Bulk Publish Grades
      .addCase(bulkPublishGrades.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(bulkPublishGrades.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(bulkPublishGrades.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to bulk publish grades' };
        state.success = false;
      })
      
      // Fetch Grade Change Requests
      .addCase(fetchGradeChangeRequests.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchGradeChangeRequests.fulfilled, (state, action) => {
        state.loading = false;
        state.gradeChangeRequests = action.payload.results || action.payload;
        
        // Handle pagination if available
        if (action.payload.count !== undefined) {
          state.pagination = {
            count: action.payload.count,
            next: action.payload.next,
            previous: action.payload.previous,
          };
        }
      })
      .addCase(fetchGradeChangeRequests.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to fetch grade change requests' };
      })
      
      // Fetch Grade Change Request By ID
      .addCase(fetchGradeChangeRequestById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchGradeChangeRequestById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedGradeChangeRequest = action.payload;
      })
      .addCase(fetchGradeChangeRequestById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to fetch grade change request' };
      })
      
      // Create Grade Change Request
      .addCase(createGradeChangeRequest.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createGradeChangeRequest.fulfilled, (state, action) => {
        state.loading = false;
        state.gradeChangeRequests.push(action.payload);
        state.success = true;
      })
      .addCase(createGradeChangeRequest.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to create grade change request' };
        state.success = false;
      })
      
      // Review Grade Change Request
      .addCase(reviewGradeChangeRequest.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(reviewGradeChangeRequest.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(reviewGradeChangeRequest.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to review grade change request' };
        state.success = false;
      })
      
      // Fetch Semester Results
      .addCase(fetchSemesterResults.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSemesterResults.fulfilled, (state, action) => {
        state.loading = false;
        state.semesterResults = action.payload.results || action.payload;
        
        // Handle pagination if available
        if (action.payload.count !== undefined) {
          state.pagination = {
            count: action.payload.count,
            next: action.payload.next,
            previous: action.payload.previous,
          };
        }
      })
      .addCase(fetchSemesterResults.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to fetch semester results' };
      })
      
      // Generate Semester Results
      .addCase(generateSemesterResults.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(generateSemesterResults.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(generateSemesterResults.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to generate semester results' };
        state.success = false;
      })
      
      // Publish Semester Results
      .addCase(publishSemesterResults.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(publishSemesterResults.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(publishSemesterResults.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to publish semester results' };
        state.success = false;
      })
      
      // Verify Result
      .addCase(verifyResult.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.verificationResult = null;
      })
      .addCase(verifyResult.fulfilled, (state, action) => {
        state.loading = false;
        state.verificationResult = action.payload;
      })
      .addCase(verifyResult.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to verify result' };
        state.verificationResult = null;
      });
  },
});

export const {
  clearGradeError,
  clearGradeSuccess,
  setSelectedGrade,
  clearSelectedGrade,
  setSelectedGradeChangeRequest,
  clearSelectedGradeChangeRequest,
  clearVerificationResult,
} = gradeSlice.actions;

export default gradeSlice.reducer;