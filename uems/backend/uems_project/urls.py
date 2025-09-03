"""
URL configuration for uems_project project.
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework import routers
from rest_framework_simplejwt.views import TokenRefreshView
from authentication.views import (
    CustomTokenObtainPairView, AuthViewSet, TwoFactorViewSet,
    LoginAttemptViewSet, UserSessionViewSet
)
from users.views import UserViewSet
from core.views import (
    CampusViewSet, FacultyViewSet, DepartmentViewSet, ProgramViewSet,
    AcademicYearViewSet, SemesterViewSet, CourseViewSet, CourseOfferingViewSet,
    EnrollmentViewSet, AttendanceRecordViewSet
)
from examination.views import (
    GradeViewSet, GradeChangeRequestViewSet, ExamTimetableViewSet,
    ExamSessionViewSet, ResultVerificationViewSet, SemesterResultViewSet,
    AuditLogViewSet
)

# Create a router for our API views
router = routers.DefaultRouter()

# Authentication routes
router.register(r'login-attempts', LoginAttemptViewSet)
router.register(r'user-sessions', UserSessionViewSet)

# User routes
router.register(r'users', UserViewSet)

# Core routes
router.register(r'campuses', CampusViewSet)
router.register(r'faculties', FacultyViewSet)
router.register(r'departments', DepartmentViewSet)
router.register(r'programs', ProgramViewSet)
router.register(r'academic-years', AcademicYearViewSet)
router.register(r'semesters', SemesterViewSet)
router.register(r'courses', CourseViewSet)
router.register(r'course-offerings', CourseOfferingViewSet)
router.register(r'enrollments', EnrollmentViewSet)
router.register(r'attendance-records', AttendanceRecordViewSet)

# Examination routes
router.register(r'grades', GradeViewSet)
router.register(r'grade-change-requests', GradeChangeRequestViewSet)
router.register(r'exam-timetables', ExamTimetableViewSet)
router.register(r'exam-sessions', ExamSessionViewSet)
router.register(r'result-verifications', ResultVerificationViewSet)
router.register(r'semester-results', SemesterResultViewSet)
router.register(r'audit-logs', AuditLogViewSet)

# Auth viewset actions
auth_list = AuthViewSet.as_view({
    'post': 'login',
})
auth_verify_2fa = AuthViewSet.as_view({
    'post': 'verify_2fa',
})
auth_logout = AuthViewSet.as_view({
    'post': 'logout',
})
auth_request_reset = AuthViewSet.as_view({
    'post': 'request_password_reset',
})
auth_confirm_reset = AuthViewSet.as_view({
    'post': 'confirm_password_reset',
})

# Two-factor viewset actions
two_factor_status = TwoFactorViewSet.as_view({
    'get': 'status',
})
two_factor_setup = TwoFactorViewSet.as_view({
    'post': 'setup',
})
two_factor_verify_setup = TwoFactorViewSet.as_view({
    'post': 'verify_setup',
})
two_factor_disable = TwoFactorViewSet.as_view({
    'post': 'disable',
})
two_factor_backup_codes = TwoFactorViewSet.as_view({
    'post': 'generate_backup_codes',
})

urlpatterns = [
    path('admin/', admin.site.urls),
    
    # API routes
    path('api/', include(router.urls)),
    
    # Authentication routes
    path('api/token/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/auth/login/', auth_list, name='auth-login'),
    path('api/auth/verify-2fa/', auth_verify_2fa, name='auth-verify-2fa'),
    path('api/auth/logout/', auth_logout, name='auth-logout'),
    path('api/auth/request-reset/', auth_request_reset, name='auth-request-reset'),
    path('api/auth/confirm-reset/', auth_confirm_reset, name='auth-confirm-reset'),
    
    # Two-factor routes
    path('api/2fa/status/', two_factor_status, name='2fa-status'),
    path('api/2fa/setup/', two_factor_setup, name='2fa-setup'),
    path('api/2fa/verify-setup/', two_factor_verify_setup, name='2fa-verify-setup'),
    path('api/2fa/disable/', two_factor_disable, name='2fa-disable'),
    path('api/2fa/backup-codes/', two_factor_backup_codes, name='2fa-backup-codes'),
]

# Serve media files in development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)