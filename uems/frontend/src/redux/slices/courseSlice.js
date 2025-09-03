import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// API base URL
const API_URL = '/api';

// Async thunks for courses
export const fetchCourses = createAsyncThunk(
  'course/fetchCourses',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/courses/`, { params });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to fetch courses' });
    }
  }
);

export const fetchCourseById = createAsyncThunk(
  'course/fetchCourseById',
  async (courseId, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/courses/${courseId}/`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to fetch course' });
    }
  }
);

export const createCourse = createAsyncThunk(
  'course/createCourse',
  async (courseData, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/courses/`, courseData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to create course' });
    }
  }
);

export const updateCourse = createAsyncThunk(
  'course/updateCourse',
  async ({ courseId, courseData }, { rejectWithValue }) => {
    try {
      const response = await axios.patch(`${API_URL}/courses/${courseId}/`, courseData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to update course' });
    }
  }
);

export const deleteCourse = createAsyncThunk(
  'course/deleteCourse',
  async (courseId, { rejectWithValue }) => {
    try {
      await axios.delete(`${API_URL}/courses/${courseId}/`);
      return courseId;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to delete course' });
    }
  }
);

// Async thunks for course offerings
export const fetchCourseOfferings = createAsyncThunk(
  'course/fetchCourseOfferings',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/course-offerings/`, { params });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to fetch course offerings' });
    }
  }
);

export const fetchCourseOfferingById = createAsyncThunk(
  'course/fetchCourseOfferingById',
  async (offeringId, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/course-offerings/${offeringId}/`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to fetch course offering' });
    }
  }
);

export const createCourseOffering = createAsyncThunk(
  'course/createCourseOffering',
  async (offeringData, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/course-offerings/`, offeringData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to create course offering' });
    }
  }
);

export const updateCourseOffering = createAsyncThunk(
  'course/updateCourseOffering',
  async ({ offeringId, offeringData }, { rejectWithValue }) => {
    try {
      const response = await axios.patch(`${API_URL}/course-offerings/${offeringId}/`, offeringData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to update course offering' });
    }
  }
);

export const deleteCourseOffering = createAsyncThunk(
  'course/deleteCourseOffering',
  async (offeringId, { rejectWithValue }) => {
    try {
      await axios.delete(`${API_URL}/course-offerings/${offeringId}/`);
      return offeringId;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to delete course offering' });
    }
  }
);

// Async thunks for enrollments
export const fetchEnrollments = createAsyncThunk(
  'course/fetchEnrollments',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/enrollments/`, { params });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to fetch enrollments' });
    }
  }
);

export const fetchEnrollmentById = createAsyncThunk(
  'course/fetchEnrollmentById',
  async (enrollmentId, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/enrollments/${enrollmentId}/`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to fetch enrollment' });
    }
  }
);

export const createEnrollment = createAsyncThunk(
  'course/createEnrollment',
  async (enrollmentData, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/enrollments/`, enrollmentData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to create enrollment' });
    }
  }
);

export const updateEnrollment = createAsyncThunk(
  'course/updateEnrollment',
  async ({ enrollmentId, enrollmentData }, { rejectWithValue }) => {
    try {
      const response = await axios.patch(`${API_URL}/enrollments/${enrollmentId}/`, enrollmentData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to update enrollment' });
    }
  }
);

export const deleteEnrollment = createAsyncThunk(
  'course/deleteEnrollment',
  async (enrollmentId, { rejectWithValue }) => {
    try {
      await axios.delete(`${API_URL}/enrollments/${enrollmentId}/`);
      return enrollmentId;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to delete enrollment' });
    }
  }
);

// Async thunks for attendance
export const fetchAttendanceRecords = createAsyncThunk(
  'course/fetchAttendanceRecords',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/attendance-records/`, { params });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to fetch attendance records' });
    }
  }
);

export const createAttendanceRecord = createAsyncThunk(
  'course/createAttendanceRecord',
  async (attendanceData, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/attendance-records/`, attendanceData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to create attendance record' });
    }
  }
);

export const bulkCreateAttendance = createAsyncThunk(
  'course/bulkCreateAttendance',
  async (bulkData, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/attendance-records/bulk_create/`, bulkData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { detail: 'Failed to create bulk attendance records' });
    }
  }
);

// Initial state
const initialState = {
  courses: [],
  selectedCourse: null,
  courseOfferings: [],
  selectedCourseOffering: null,
  enrollments: [],
  selectedEnrollment: null,
  attendanceRecords: [],
  loading: false,
  error: null,
  success: false,
  pagination: {
    count: 0,
    next: null,
    previous: null,
  },
};

// Course slice
const courseSlice = createSlice({
  name: 'course',
  initialState,
  reducers: {
    clearCourseError: (state) => {
      state.error = null;
    },
    clearCourseSuccess: (state) => {
      state.success = false;
    },
    setSelectedCourse: (state, action) => {
      state.selectedCourse = action.payload;
    },
    clearSelectedCourse: (state) => {
      state.selectedCourse = null;
    },
    setSelectedCourseOffering: (state, action) => {
      state.selectedCourseOffering = action.payload;
    },
    clearSelectedCourseOffering: (state) => {
      state.selectedCourseOffering = null;
    },
    setSelectedEnrollment: (state, action) => {
      state.selectedEnrollment = action.payload;
    },
    clearSelectedEnrollment: (state) => {
      state.selectedEnrollment = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Courses
      .addCase(fetchCourses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCourses.fulfilled, (state, action) => {
        state.loading = false;
        state.courses = action.payload.results || action.payload;
        
        // Handle pagination if available
        if (action.payload.count !== undefined) {
          state.pagination = {
            count: action.payload.count,
            next: action.payload.next,
            previous: action.payload.previous,
          };
        }
      })
      .addCase(fetchCourses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to fetch courses' };
      })
      
      // Fetch Course By ID
      .addCase(fetchCourseById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCourseById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedCourse = action.payload;
      })
      .addCase(fetchCourseById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to fetch course' };
      })
      
      // Create Course
      .addCase(createCourse.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createCourse.fulfilled, (state, action) => {
        state.loading = false;
        state.courses.push(action.payload);
        state.success = true;
      })
      .addCase(createCourse.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to create course' };
        state.success = false;
      })
      
      // Update Course
      .addCase(updateCourse.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(updateCourse.fulfilled, (state, action) => {
        state.loading = false;
        
        // Update in courses array
        const index = state.courses.findIndex(course => course.id === action.payload.id);
        if (index !== -1) {
          state.courses[index] = action.payload;
        }
        
        // Update selected course if it's the same
        if (state.selectedCourse && state.selectedCourse.id === action.payload.id) {
          state.selectedCourse = action.payload;
        }
        
        state.success = true;
      })
      .addCase(updateCourse.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to update course' };
        state.success = false;
      })
      
      // Delete Course
      .addCase(deleteCourse.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(deleteCourse.fulfilled, (state, action) => {
        state.loading = false;
        state.courses = state.courses.filter(course => course.id !== action.payload);
        
        // Clear selected course if it's the same
        if (state.selectedCourse && state.selectedCourse.id === action.payload) {
          state.selectedCourse = null;
        }
        
        state.success = true;
      })
      .addCase(deleteCourse.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to delete course' };
        state.success = false;
      })
      
      // Fetch Course Offerings
      .addCase(fetchCourseOfferings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCourseOfferings.fulfilled, (state, action) => {
        state.loading = false;
        state.courseOfferings = action.payload.results || action.payload;
        
        // Handle pagination if available
        if (action.payload.count !== undefined) {
          state.pagination = {
            count: action.payload.count,
            next: action.payload.next,
            previous: action.payload.previous,
          };
        }
      })
      .addCase(fetchCourseOfferings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to fetch course offerings' };
      })
      
      // Fetch Course Offering By ID
      .addCase(fetchCourseOfferingById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCourseOfferingById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedCourseOffering = action.payload;
      })
      .addCase(fetchCourseOfferingById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to fetch course offering' };
      })
      
      // Create Course Offering
      .addCase(createCourseOffering.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createCourseOffering.fulfilled, (state, action) => {
        state.loading = false;
        state.courseOfferings.push(action.payload);
        state.success = true;
      })
      .addCase(createCourseOffering.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to create course offering' };
        state.success = false;
      })
      
      // Update Course Offering
      .addCase(updateCourseOffering.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(updateCourseOffering.fulfilled, (state, action) => {
        state.loading = false;
        
        // Update in courseOfferings array
        const index = state.courseOfferings.findIndex(offering => offering.id === action.payload.id);
        if (index !== -1) {
          state.courseOfferings[index] = action.payload;
        }
        
        // Update selected course offering if it's the same
        if (state.selectedCourseOffering && state.selectedCourseOffering.id === action.payload.id) {
          state.selectedCourseOffering = action.payload;
        }
        
        state.success = true;
      })
      .addCase(updateCourseOffering.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to update course offering' };
        state.success = false;
      })
      
      // Delete Course Offering
      .addCase(deleteCourseOffering.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(deleteCourseOffering.fulfilled, (state, action) => {
        state.loading = false;
        state.courseOfferings = state.courseOfferings.filter(offering => offering.id !== action.payload);
        
        // Clear selected course offering if it's the same
        if (state.selectedCourseOffering && state.selectedCourseOffering.id === action.payload) {
          state.selectedCourseOffering = null;
        }
        
        state.success = true;
      })
      .addCase(deleteCourseOffering.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to delete course offering' };
        state.success = false;
      })
      
      // Fetch Enrollments
      .addCase(fetchEnrollments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchEnrollments.fulfilled, (state, action) => {
        state.loading = false;
        state.enrollments = action.payload.results || action.payload;
        
        // Handle pagination if available
        if (action.payload.count !== undefined) {
          state.pagination = {
            count: action.payload.count,
            next: action.payload.next,
            previous: action.payload.previous,
          };
        }
      })
      .addCase(fetchEnrollments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to fetch enrollments' };
      })
      
      // Fetch Enrollment By ID
      .addCase(fetchEnrollmentById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchEnrollmentById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedEnrollment = action.payload;
      })
      .addCase(fetchEnrollmentById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to fetch enrollment' };
      })
      
      // Create Enrollment
      .addCase(createEnrollment.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createEnrollment.fulfilled, (state, action) => {
        state.loading = false;
        state.enrollments.push(action.payload);
        state.success = true;
      })
      .addCase(createEnrollment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to create enrollment' };
        state.success = false;
      })
      
      // Update Enrollment
      .addCase(updateEnrollment.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(updateEnrollment.fulfilled, (state, action) => {
        state.loading = false;
        
        // Update in enrollments array
        const index = state.enrollments.findIndex(enrollment => enrollment.id === action.payload.id);
        if (index !== -1) {
          state.enrollments[index] = action.payload;
        }
        
        // Update selected enrollment if it's the same
        if (state.selectedEnrollment && state.selectedEnrollment.id === action.payload.id) {
          state.selectedEnrollment = action.payload;
        }
        
        state.success = true;
      })
      .addCase(updateEnrollment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to update enrollment' };
        state.success = false;
      })
      
      // Delete Enrollment
      .addCase(deleteEnrollment.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(deleteEnrollment.fulfilled, (state, action) => {
        state.loading = false;
        state.enrollments = state.enrollments.filter(enrollment => enrollment.id !== action.payload);
        
        // Clear selected enrollment if it's the same
        if (state.selectedEnrollment && state.selectedEnrollment.id === action.payload) {
          state.selectedEnrollment = null;
        }
        
        state.success = true;
      })
      .addCase(deleteEnrollment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to delete enrollment' };
        state.success = false;
      })
      
      // Fetch Attendance Records
      .addCase(fetchAttendanceRecords.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAttendanceRecords.fulfilled, (state, action) => {
        state.loading = false;
        state.attendanceRecords = action.payload.results || action.payload;
        
        // Handle pagination if available
        if (action.payload.count !== undefined) {
          state.pagination = {
            count: action.payload.count,
            next: action.payload.next,
            previous: action.payload.previous,
          };
        }
      })
      .addCase(fetchAttendanceRecords.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to fetch attendance records' };
      })
      
      // Create Attendance Record
      .addCase(createAttendanceRecord.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createAttendanceRecord.fulfilled, (state, action) => {
        state.loading = false;
        state.attendanceRecords.push(action.payload);
        state.success = true;
      })
      .addCase(createAttendanceRecord.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to create attendance record' };
        state.success = false;
      })
      
      // Bulk Create Attendance
      .addCase(bulkCreateAttendance.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(bulkCreateAttendance.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(bulkCreateAttendance.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { detail: 'Failed to create bulk attendance records' };
        state.success = false;
      });
  },
});

export const {
  clearCourseError,
  clearCourseSuccess,
  setSelectedCourse,
  clearSelectedCourse,
  setSelectedCourseOffering,
  clearSelectedCourseOffering,
  setSelectedEnrollment,
  clearSelectedEnrollment,
} = courseSlice.actions;

export default courseSlice.reducer;