import { SyncEntityType } from './syncService';

/**
 * Mock data service for testing offline functionality
 * This service provides mock data for various entities when the application is offline
 */
export class MockDataService {
  private static instance: MockDataService;

  private constructor() {
    // Initialize mock data service
  }

  /**
   * Get the singleton instance
   */
  public static getInstance(): MockDataService {
    if (!MockDataService.instance) {
      MockDataService.instance = new MockDataService();
    }
    return MockDataService.instance;
  }

  /**
   * Get mock data for dashboard
   */
  public getDashboardData(role: string): {
    stats: any;
    notifications: any[];
    actions: any[];
    recentActivity: any[];
  } {
    // Return different data based on user role
    switch (role.toUpperCase()) {
      case 'ADMIN':
        return this.getAdminDashboardData();
      case 'LECTURER':
        return this.getLecturerDashboardData();
      case 'STUDENT':
        return this.getStudentDashboardData();
      case 'DATA_ENTRY':
        return this.getDataEntryDashboardData();
      case 'QA':
        return this.getQADashboardData();
      case 'DEAN':
        return this.getDeanDashboardData();
      default:
        return this.getDefaultDashboardData();
    }
  }

  /**
   * Get mock data for admin dashboard
   */
  private getAdminDashboardData() {
    return {
      stats: {
        totalStudents: 3245,
        totalCourses: 187,
        pendingGrades: 42,
        upcomingExams: 15,
        completedGrades: 145,
        totalGrades: 187
      },
      notifications: [
        {
          id: 1,
          title: 'System Update',
          message: 'The system will be updated tonight at 10:00 PM. Please save your work before that time.',
          type: 'info',
          date: '2 hours ago',
          link: '/notifications/1'
        },
        {
          id: 2,
          title: 'Grade Verification Required',
          message: 'There are 15 grade submissions awaiting your verification.',
          type: 'warning',
          date: '1 day ago',
          link: '/grades/pending'
        },
        {
          id: 3,
          title: 'New User Registrations',
          message: '12 new user accounts have been created and need approval.',
          type: 'info',
          date: '2 days ago',
          link: '/users/pending'
        }
      ],
      actions: [
        {
          id: 1,
          title: 'Verify Grades',
          description: 'Review and approve submitted grades',
          icon: 'AssessmentIcon',
          link: '/grades/verify',
          color: 'primary.main'
        },
        {
          id: 2,
          title: 'Manage Users',
          description: 'Add, edit, or deactivate user accounts',
          icon: 'PeopleIcon',
          link: '/users',
          color: 'secondary.main'
        },
        {
          id: 3,
          title: 'System Settings',
          description: 'Configure system parameters and options',
          icon: 'SettingsIcon',
          link: '/settings',
          color: 'info.main'
        },
        {
          id: 4,
          title: 'Generate Reports',
          description: 'Create and download system reports',
          icon: 'DescriptionIcon',
          link: '/reports',
          color: 'success.main'
        }
      ],
      recentActivity: [
        {
          id: 1,
          action: 'Grade Verification',
          date: '2 hours ago',
          details: 'Verified 23 grades for CSC101 - Introduction to Computer Science'
        },
        {
          id: 2,
          action: 'User Account Created',
          date: '5 hours ago',
          details: 'Created new lecturer account for Dr. James Wilson'
        },
        {
          id: 3,
          action: 'Exam Schedule Updated',
          date: '1 day ago',
          details: 'Updated exam schedule for Fall 2025 semester'
        },
        {
          id: 4,
          action: 'System Backup',
          date: '2 days ago',
          details: 'Automatic system backup completed successfully'
        }
      ]
    };
  }

  /**
   * Get mock data for lecturer dashboard
   */
  private getLecturerDashboardData() {
    return {
      stats: {
        totalStudents: 187,
        totalCourses: 4,
        pendingGrades: 2,
        upcomingExams: 3,
        completedGrades: 2,
        totalGrades: 4
      },
      notifications: [
        {
          id: 1,
          title: 'Grade Submission Reminder',
          message: 'Please submit grades for CSC202 by Friday, September 5, 2025.',
          type: 'warning',
          date: '3 hours ago',
          link: '/grades/submit/CSC202'
        },
        {
          id: 2,
          title: 'Exam Schedule Published',
          message: 'The exam schedule for your courses has been published.',
          type: 'info',
          date: '1 day ago',
          link: '/exams/schedule'
        }
      ],
      actions: [
        {
          id: 1,
          title: 'Submit Grades',
          description: 'Enter and submit student grades',
          icon: 'AssessmentIcon',
          link: '/grades/submit',
          color: 'primary.main'
        },
        {
          id: 2,
          title: 'View Exam Schedule',
          description: 'Check upcoming examination dates',
          icon: 'EventIcon',
          link: '/exams/schedule',
          color: 'info.main'
        },
        {
          id: 3,
          title: 'Attendance Records',
          description: 'View and update class attendance',
          icon: 'PeopleIcon',
          link: '/attendance',
          color: 'success.main'
        }
      ],
      recentActivity: [
        {
          id: 1,
          action: 'Grade Submission',
          date: '1 day ago',
          details: 'Submitted grades for CSC101 - Introduction to Computer Science'
        },
        {
          id: 2,
          action: 'Attendance Update',
          date: '2 days ago',
          details: 'Updated attendance records for CSC303'
        }
      ]
    };
  }

  /**
   * Get mock data for student dashboard
   */
  private getStudentDashboardData() {
    return {
      stats: {
        totalCourses: 5,
        upcomingExams: 3
      },
      notifications: [
        {
          id: 1,
          title: 'New Grade Posted',
          message: 'Your grade for MTH201 has been posted.',
          type: 'info',
          date: '5 hours ago',
          link: '/grades'
        },
        {
          id: 2,
          title: 'Exam Schedule Updated',
          message: 'The exam date for CSC202 has been changed to September 10, 2025.',
          type: 'warning',
          date: '1 day ago',
          link: '/exams/schedule'
        }
      ],
      actions: [
        {
          id: 1,
          title: 'View Grades',
          description: 'Check your current and past grades',
          icon: 'AssessmentIcon',
          link: '/grades',
          color: 'primary.main'
        },
        {
          id: 2,
          title: 'Exam Schedule',
          description: 'View your upcoming examinations',
          icon: 'EventIcon',
          link: '/exams/schedule',
          color: 'info.main'
        },
        {
          id: 3,
          title: 'Course Registration',
          description: 'Register for courses or view current courses',
          icon: 'MenuBookIcon',
          link: '/courses',
          color: 'success.main'
        }
      ],
      recentActivity: [
        {
          id: 1,
          action: 'Grade Posted',
          date: '5 hours ago',
          details: 'MTH201 - Calculus II: B+'
        },
        {
          id: 2,
          action: 'Course Registration',
          date: '1 week ago',
          details: 'Registered for 5 courses for Fall 2025'
        }
      ]
    };
  }

  /**
   * Get mock data for data entry dashboard
   */
  private getDataEntryDashboardData() {
    return {
      stats: {
        totalStudents: 3245,
        totalCourses: 187,
        pendingGrades: 35,
        upcomingExams: 15,
        completedGrades: 152,
        totalGrades: 187
      },
      notifications: [
        {
          id: 1,
          title: 'Grade Entry Required',
          message: 'Please enter grades for CSC101 submitted by Dr. Johnson.',
          type: 'info',
          date: '3 hours ago',
          link: '/grades/entry/CSC101'
        },
        {
          id: 2,
          title: 'Data Verification Needed',
          message: 'Student records for the new intake need verification.',
          type: 'warning',
          date: '1 day ago',
          link: '/students/verify'
        }
      ],
      actions: [
        {
          id: 1,
          title: 'Enter Grades',
          description: 'Input grades from paper submissions',
          icon: 'AssessmentIcon',
          link: '/grades/entry',
          color: 'primary.main'
        },
        {
          id: 2,
          title: 'Verify Student Data',
          description: 'Check and correct student information',
          icon: 'PeopleIcon',
          link: '/students/verify',
          color: 'secondary.main'
        },
        {
          id: 3,
          title: 'Import Data',
          description: 'Import data from external sources',
          icon: 'CloudUploadIcon',
          link: '/data/import',
          color: 'info.main'
        }
      ],
      recentActivity: [
        {
          id: 1,
          action: 'Grade Entry',
          date: '1 day ago',
          details: 'Entered grades for PHY101 - Introduction to Physics'
        },
        {
          id: 2,
          action: 'Student Record Update',
          date: '2 days ago',
          details: 'Updated contact information for 15 students'
        }
      ]
    };
  }

  /**
   * Get mock data for QA dashboard
   */
  private getQADashboardData() {
    return {
      stats: {
        totalStudents: 3245,
        totalCourses: 187,
        pendingGrades: 42,
        upcomingExams: 15,
        completedGrades: 145,
        totalGrades: 187
      },
      notifications: [
        {
          id: 1,
          title: 'Grade Verification Required',
          message: 'There are 15 grade submissions awaiting your verification.',
          type: 'warning',
          date: '1 day ago',
          link: '/grades/verify'
        },
        {
          id: 2,
          title: 'Exam Quality Review',
          message: 'Please review the quality of upcoming exam papers.',
          type: 'info',
          date: '2 days ago',
          link: '/exams/review'
        }
      ],
      actions: [
        {
          id: 1,
          title: 'Verify Grades',
          description: 'Review and approve submitted grades',
          icon: 'AssessmentIcon',
          link: '/grades/verify',
          color: 'primary.main'
        },
        {
          id: 2,
          title: 'Review Exams',
          description: 'Check exam papers for quality',
          icon: 'DescriptionIcon',
          link: '/exams/review',
          color: 'secondary.main'
        },
        {
          id: 3,
          title: 'Generate Reports',
          description: 'Create quality assurance reports',
          icon: 'BarChartIcon',
          link: '/reports',
          color: 'info.main'
        }
      ],
      recentActivity: [
        {
          id: 1,
          action: 'Grade Verification',
          date: '2 hours ago',
          details: 'Verified 23 grades for CSC101 - Introduction to Computer Science'
        },
        {
          id: 2,
          action: 'Exam Review',
          date: '1 day ago',
          details: 'Reviewed and approved exam papers for MTH201'
        }
      ]
    };
  }

  /**
   * Get mock data for dean dashboard
   */
  private getDeanDashboardData() {
    return {
      stats: {
        totalStudents: 845,
        totalCourses: 42,
        pendingGrades: 12,
        upcomingExams: 8,
        completedGrades: 30,
        totalGrades: 42
      },
      notifications: [
        {
          id: 1,
          title: 'Grade Approval Required',
          message: 'There are 12 grade submissions awaiting your approval.',
          type: 'warning',
          date: '1 day ago',
          link: '/grades/approve'
        },
        {
          id: 2,
          title: 'Faculty Meeting',
          message: 'Reminder: Faculty meeting tomorrow at 10:00 AM.',
          type: 'info',
          date: '2 days ago',
          link: '/calendar'
        }
      ],
      actions: [
        {
          id: 1,
          title: 'Approve Grades',
          description: 'Review and approve submitted grades',
          icon: 'AssessmentIcon',
          link: '/grades/approve',
          color: 'primary.main'
        },
        {
          id: 2,
          title: 'Faculty Management',
          description: 'Manage faculty members and assignments',
          icon: 'PeopleIcon',
          link: '/faculty',
          color: 'secondary.main'
        },
        {
          id: 3,
          title: 'Department Reports',
          description: 'View department performance reports',
          icon: 'BarChartIcon',
          link: '/reports/department',
          color: 'info.main'
        }
      ],
      recentActivity: [
        {
          id: 1,
          action: 'Grade Approval',
          date: '2 hours ago',
          details: 'Approved grades for CSC101 - Introduction to Computer Science'
        },
        {
          id: 2,
          action: 'Faculty Assignment',
          date: '1 day ago',
          details: 'Assigned Dr. Johnson to teach CSC303 for Fall 2025'
        }
      ]
    };
  }

  /**
   * Get default mock data for dashboard
   */
  private getDefaultDashboardData() {
    return {
      stats: {
        totalStudents: 3245,
        totalCourses: 187,
        pendingGrades: 42,
        upcomingExams: 15,
        completedGrades: 145,
        totalGrades: 187
      },
      notifications: [
        {
          id: 1,
          title: 'System Notification',
          message: 'Welcome to the UniMak Examination Management System.',
          type: 'info',
          date: '1 hour ago'
        }
      ],
      actions: [
        {
          id: 1,
          title: 'View Dashboard',
          description: 'Go to your personalized dashboard',
          icon: 'DashboardIcon',
          link: '/dashboard',
          color: 'primary.main'
        },
        {
          id: 2,
          title: 'Profile Settings',
          description: 'Update your profile information',
          icon: 'PersonIcon',
          link: '/profile',
          color: 'secondary.main'
        }
      ],
      recentActivity: []
    };
  }

  /**
   * Get mock exam timetable data
   */
  public getExamTimetable() {
    return {
      academicYear: '2025/2026',
      semester: 'Fall',
      exams: [
        {
          id: 1,
          courseCode: 'CSC101',
          courseTitle: 'Introduction to Computer Science',
          date: '2025-10-15',
          startTime: '09:00',
          endTime: '11:00',
          venue: 'Main Hall A',
          invigilators: ['Dr. James Wilson', 'Mrs. Sarah Johnson']
        },
        {
          id: 2,
          courseCode: 'MTH201',
          courseTitle: 'Calculus II',
          date: '2025-10-16',
          startTime: '13:00',
          endTime: '15:00',
          venue: 'Science Block Room 302',
          invigilators: ['Dr. Robert Chen', 'Mr. David Smith']
        },
        {
          id: 3,
          courseCode: 'ENG105',
          courseTitle: 'Academic Writing',
          date: '2025-10-17',
          startTime: '09:00',
          endTime: '11:00',
          venue: 'Arts Block Room 101',
          invigilators: ['Prof. Elizabeth Taylor', 'Dr. Michael Brown']
        },
        {
          id: 4,
          courseCode: 'PHY101',
          courseTitle: 'Introduction to Physics',
          date: '2025-10-18',
          startTime: '13:00',
          endTime: '15:00',
          venue: 'Science Block Room 201',
          invigilators: ['Dr. Thomas White', 'Mrs. Jennifer Davis']
        },
        {
          id: 5,
          courseCode: 'CSC202',
          courseTitle: 'Data Structures and Algorithms',
          date: '2025-10-19',
          startTime: '09:00',
          endTime: '12:00',
          venue: 'Main Hall B',
          invigilators: ['Dr. James Wilson', 'Dr. Lisa Martinez']
        }
      ]
    };
  }

  /**
   * Get mock student result data
   */
  public getStudentResult(studentId: string) {
    return {
      student: {
        id: studentId,
        name: 'John Doe',
        matricNumber: 'UNI/2022/001',
        program: 'Bachelor of Science in Computer Science',
        level: '200',
        academicYear: '2025/2026',
        semester: 'Fall'
      },
      results: [
        {
          courseCode: 'CSC101',
          courseTitle: 'Introduction to Computer Science',
          creditHours: 3,
          grade: 'A',
          gradePoint: 4.0
        },
        {
          courseCode: 'MTH201',
          courseTitle: 'Calculus II',
          creditHours: 3,
          grade: 'B+',
          gradePoint: 3.5
        },
        {
          courseCode: 'ENG105',
          courseTitle: 'Academic Writing',
          creditHours: 2,
          grade: 'A-',
          gradePoint: 3.7
        },
        {
          courseCode: 'PHY101',
          courseTitle: 'Introduction to Physics',
          creditHours: 3,
          grade: 'B',
          gradePoint: 3.0
        },
        {
          courseCode: 'CSC202',
          courseTitle: 'Data Structures and Algorithms',
          creditHours: 3,
          grade: 'A',
          gradePoint: 4.0
        }
      ],
      summary: {
        totalCreditHours: 14,
        gpa: 3.64,
        cgpa: 3.72,
        standing: 'Good Standing'
      }
    };
  }

  /**
   * Get mock data for a specific entity type
   */
  public getMockData(type: SyncEntityType, id?: string | number) {
    switch (type) {
      case SyncEntityType.GRADE:
        return this.getMockGradeData(id);
      case SyncEntityType.ATTENDANCE:
        return this.getMockAttendanceData(id);
      case SyncEntityType.EXAM_TIMETABLE:
        return this.getExamTimetable();
      case SyncEntityType.USER_PROFILE:
        return this.getMockUserProfileData(id);
      case SyncEntityType.COURSE:
        return this.getMockCourseData(id);
      case SyncEntityType.STUDENT:
        return this.getMockStudentData(id);
      case SyncEntityType.RESULT:
        return this.getStudentResult(id as string);
      default:
        return null;
    }
  }

  /**
   * Get mock grade data
   */
  private getMockGradeData(id?: string | number) {
    // Return mock grade data
    return {
      id: id || 1,
      courseCode: 'CSC101',
      courseTitle: 'Introduction to Computer Science',
      studentId: 'UNI/2022/001',
      studentName: 'John Doe',
      grade: 'A',
      score: 85,
      submittedBy: 'Dr. James Wilson',
      submittedDate: '2025-09-01',
      status: 'approved',
      comments: 'Excellent work throughout the semester.'
    };
  }

  /**
   * Get mock attendance data
   */
  private getMockAttendanceData(id?: string | number) {
    // Return mock attendance data
    return {
      id: id || 1,
      courseCode: 'CSC101',
      courseTitle: 'Introduction to Computer Science',
      date: '2025-09-01',
      students: [
        {
          id: 'UNI/2022/001',
          name: 'John Doe',
          present: true
        },
        {
          id: 'UNI/2022/002',
          name: 'Jane Smith',
          present: true
        },
        {
          id: 'UNI/2022/003',
          name: 'Robert Johnson',
          present: false
        }
      ],
      totalPresent: 2,
      totalAbsent: 1,
      recordedBy: 'Dr. James Wilson'
    };
  }

  /**
   * Get mock user profile data
   */
  private getMockUserProfileData(id?: string | number) {
    // Return mock user profile data
    return {
      id: id || 1,
      username: 'jdoe',
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
      role: 'STUDENT',
      matricNumber: 'UNI/2022/001',
      program: 'Bachelor of Science in Computer Science',
      level: '200',
      phoneNumber: '+1234567890',
      lastLogin: '2025-09-01T10:30:00Z'
    };
  }

  /**
   * Get mock course data
   */
  private getMockCourseData(id?: string | number) {
    // Return mock course data
    return {
      id: id || 1,
      code: 'CSC101',
      title: 'Introduction to Computer Science',
      creditHours: 3,
      description: 'An introductory course to computer science concepts and programming.',
      department: 'Computer Science',
      faculty: 'Science and Technology',
      lecturer: 'Dr. James Wilson',
      semester: 'Fall',
      academicYear: '2025/2026',
      enrolledStudents: 45
    };
  }

  /**
   * Get mock student data
   */
  private getMockStudentData(id?: string | number) {
    // Return mock student data
    return {
      id: id || 1,
      matricNumber: 'UNI/2022/001',
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
      program: 'Bachelor of Science in Computer Science',
      level: '200',
      dateOfBirth: '2000-05-15',
      gender: 'Male',
      address: '123 University Avenue, Makeni',
      phoneNumber: '+1234567890',
      guardianName: 'Robert Doe',
      guardianContact: '+0987654321',
      enrollmentDate: '2022-09-01'
    };
  }
}

export default MockDataService.getInstance();