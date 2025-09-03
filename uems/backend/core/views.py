from rest_framework import viewsets, permissions, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from .models import (
    Campus, Faculty, Department, Program, AcademicYear, Semester,
    Course, CourseOffering, Enrollment, AttendanceRecord
)
from .serializers import (
    CampusSerializer, FacultySerializer, DepartmentSerializer, ProgramSerializer,
    AcademicYearSerializer, SemesterSerializer, CourseSerializer, CourseOfferingSerializer,
    EnrollmentSerializer, AttendanceRecordSerializer, BulkAttendanceSerializer
)
from examination.models import AuditLog
from users.models import User
from django.db import transaction
from django.utils import timezone

class IsAdminOrReadOnly(permissions.BasePermission):
    """
    Custom permission to only allow admins to create/update/delete objects.
    """
    def has_permission(self, request, view):
        # Read permissions are allowed to any request
        if request.method in permissions.SAFE_METHODS:
            return True
        
        # Write permissions are only allowed to admin users
        return request.user.is_admin or request.user.is_campus_admin

class CampusViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing campuses
    """
    queryset = Campus.objects.all()
    serializer_class = CampusSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['is_active']
    search_fields = ['name', 'code', 'address']
    ordering_fields = ['name', 'code']
    
    def perform_create(self, serializer):
        campus = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.CREATE,
            content_type='Campus',
            object_id=str(campus.id),
            object_repr=str(campus),
            action_details=f"Created campus: {campus.name}"
        )
    
    def perform_update(self, serializer):
        campus = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.UPDATE,
            content_type='Campus',
            object_id=str(campus.id),
            object_repr=str(campus),
            action_details=f"Updated campus: {campus.name}"
        )
    
    def perform_destroy(self, instance):
        # Log the action before deleting
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.DELETE,
            content_type='Campus',
            object_id=str(instance.id),
            object_repr=str(instance),
            action_details=f"Deleted campus: {instance.name}"
        )
        
        instance.delete()

class FacultyViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing faculties
    """
    queryset = Faculty.objects.all()
    serializer_class = FacultySerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['campus', 'is_active']
    search_fields = ['name', 'code', 'description']
    ordering_fields = ['name', 'code']
    
    def perform_create(self, serializer):
        faculty = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.CREATE,
            content_type='Faculty',
            object_id=str(faculty.id),
            object_repr=str(faculty),
            action_details=f"Created faculty: {faculty.name}"
        )
    
    def perform_update(self, serializer):
        faculty = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.UPDATE,
            content_type='Faculty',
            object_id=str(faculty.id),
            object_repr=str(faculty),
            action_details=f"Updated faculty: {faculty.name}"
        )
    
    def perform_destroy(self, instance):
        # Log the action before deleting
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.DELETE,
            content_type='Faculty',
            object_id=str(instance.id),
            object_repr=str(instance),
            action_details=f"Deleted faculty: {instance.name}"
        )
        
        instance.delete()

class DepartmentViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing departments
    """
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['faculty', 'is_active']
    search_fields = ['name', 'code', 'description']
    ordering_fields = ['name', 'code']
    
    def get_queryset(self):
        user = self.request.user
        
        # Admin users can see all departments
        if user.is_admin:
            return Department.objects.all()
        
        # Campus admins can see departments in their campus
        if user.is_campus_admin and user.campus:
            return Department.objects.filter(faculty__campus=user.campus)
        
        # Deans can see departments in their faculty
        if user.is_dean and user.faculty:
            return Department.objects.filter(faculty=user.faculty)
        
        # Other users can see all departments
        return Department.objects.all()
    
    def perform_create(self, serializer):
        department = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.CREATE,
            content_type='Department',
            object_id=str(department.id),
            object_repr=str(department),
            action_details=f"Created department: {department.name}"
        )
    
    def perform_update(self, serializer):
        department = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.UPDATE,
            content_type='Department',
            object_id=str(department.id),
            object_repr=str(department),
            action_details=f"Updated department: {department.name}"
        )
    
    def perform_destroy(self, instance):
        # Log the action before deleting
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.DELETE,
            content_type='Department',
            object_id=str(instance.id),
            object_repr=str(instance),
            action_details=f"Deleted department: {instance.name}"
        )
        
        instance.delete()

class ProgramViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing programs
    """
    queryset = Program.objects.all()
    serializer_class = ProgramSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['department', 'level', 'is_active']
    search_fields = ['name', 'code', 'description']
    ordering_fields = ['name', 'code', 'level']
    
    def get_queryset(self):
        user = self.request.user
        
        # Admin users can see all programs
        if user.is_admin:
            return Program.objects.all()
        
        # Campus admins can see programs in their campus
        if user.is_campus_admin and user.campus:
            return Program.objects.filter(department__faculty__campus=user.campus)
        
        # Deans can see programs in their faculty
        if user.is_dean and user.faculty:
            return Program.objects.filter(department__faculty=user.faculty)
        
        # Department heads can see programs in their department
        if user.role == User.Role.DEAN and user.department:
            return Program.objects.filter(department=user.department)
        
        # Other users can see all programs
        return Program.objects.all()
    
    def perform_create(self, serializer):
        program = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.CREATE,
            content_type='Program',
            object_id=str(program.id),
            object_repr=str(program),
            action_details=f"Created program: {program.name}"
        )
    
    def perform_update(self, serializer):
        program = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.UPDATE,
            content_type='Program',
            object_id=str(program.id),
            object_repr=str(program),
            action_details=f"Updated program: {program.name}"
        )
    
    def perform_destroy(self, instance):
        # Log the action before deleting
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.DELETE,
            content_type='Program',
            object_id=str(instance.id),
            object_repr=str(instance),
            action_details=f"Deleted program: {instance.name}"
        )
        
        instance.delete()

class AcademicYearViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing academic years
    """
    queryset = AcademicYear.objects.all()
    serializer_class = AcademicYearSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name']
    ordering_fields = ['name', 'start_date', 'end_date']
    
    @action(detail=False, methods=['get'])
    def current(self, request):
        """
        Get the current academic year
        """
        try:
            current_year = AcademicYear.objects.get(is_current=True)
            serializer = self.get_serializer(current_year)
            return Response(serializer.data)
        except AcademicYear.DoesNotExist:
            return Response(
                {"detail": "No current academic year set."},
                status=status.HTTP_404_NOT_FOUND
            )
    
    def perform_create(self, serializer):
        academic_year = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.CREATE,
            content_type='AcademicYear',
            object_id=str(academic_year.id),
            object_repr=str(academic_year),
            action_details=f"Created academic year: {academic_year.name}"
        )
    
    def perform_update(self, serializer):
        academic_year = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.UPDATE,
            content_type='AcademicYear',
            object_id=str(academic_year.id),
            object_repr=str(academic_year),
            action_details=f"Updated academic year: {academic_year.name}"
        )
    
    def perform_destroy(self, instance):
        # Log the action before deleting
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.DELETE,
            content_type='AcademicYear',
            object_id=str(instance.id),
            object_repr=str(instance),
            action_details=f"Deleted academic year: {instance.name}"
        )
        
        instance.delete()

class SemesterViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing semesters
    """
    queryset = Semester.objects.all()
    serializer_class = SemesterSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['academic_year', 'semester_type', 'is_current']
    ordering_fields = ['academic_year', 'semester_type', 'start_date', 'end_date']
    
    @action(detail=False, methods=['get'])
    def current(self, request):
        """
        Get the current semester
        """
        try:
            current_semester = Semester.objects.get(is_current=True)
            serializer = self.get_serializer(current_semester)
            return Response(serializer.data)
        except Semester.DoesNotExist:
            return Response(
                {"detail": "No current semester set."},
                status=status.HTTP_404_NOT_FOUND
            )
    
    def perform_create(self, serializer):
        semester = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.CREATE,
            content_type='Semester',
            object_id=str(semester.id),
            object_repr=str(semester),
            action_details=f"Created semester: {semester}"
        )
    
    def perform_update(self, serializer):
        semester = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.UPDATE,
            content_type='Semester',
            object_id=str(semester.id),
            object_repr=str(semester),
            action_details=f"Updated semester: {semester}"
        )
    
    def perform_destroy(self, instance):
        # Log the action before deleting
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.DELETE,
            content_type='Semester',
            object_id=str(instance.id),
            object_repr=str(instance),
            action_details=f"Deleted semester: {instance}"
        )
        
        instance.delete()

class CourseViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing courses
    """
    queryset = Course.objects.all()
    serializer_class = CourseSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['department', 'programs', 'is_active']
    search_fields = ['code', 'title', 'description']
    ordering_fields = ['code', 'title', 'credit_hours']
    
    def get_queryset(self):
        user = self.request.user
        
        # Admin users can see all courses
        if user.is_admin:
            return Course.objects.all()
        
        # Campus admins can see courses in their campus
        if user.is_campus_admin and user.campus:
            return Course.objects.filter(department__faculty__campus=user.campus)
        
        # Deans can see courses in their faculty
        if user.is_dean and user.faculty:
            return Course.objects.filter(department__faculty=user.faculty)
        
        # Department heads can see courses in their department
        if user.role == User.Role.DEAN and user.department:
            return Course.objects.filter(department=user.department)
        
        # Lecturers can see courses they teach
        if user.is_lecturer:
            taught_course_ids = user.taught_courses.values_list('course_id', flat=True)
            return Course.objects.filter(id__in=taught_course_ids)
        
        # Students can see courses they are enrolled in
        if user.is_student:
            enrolled_course_ids = user.enrollments.values_list('course_offering__course_id', flat=True)
            return Course.objects.filter(id__in=enrolled_course_ids)
        
        # Other users can see all courses
        return Course.objects.all()
    
    def perform_create(self, serializer):
        course = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.CREATE,
            content_type='Course',
            object_id=str(course.id),
            object_repr=str(course),
            action_details=f"Created course: {course.code} - {course.title}"
        )
    
    def perform_update(self, serializer):
        course = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.UPDATE,
            content_type='Course',
            object_id=str(course.id),
            object_repr=str(course),
            action_details=f"Updated course: {course.code} - {course.title}"
        )
    
    def perform_destroy(self, instance):
        # Log the action before deleting
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.DELETE,
            content_type='Course',
            object_id=str(instance.id),
            object_repr=str(instance),
            action_details=f"Deleted course: {instance.code} - {instance.title}"
        )
        
        instance.delete()

class CourseOfferingViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing course offerings
    """
    queryset = CourseOffering.objects.all()
    serializer_class = CourseOfferingSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['course', 'semester', 'campus', 'lecturer', 'is_active']
    search_fields = ['course__code', 'course__title']
    ordering_fields = ['semester', 'course__code']
    
    def get_queryset(self):
        user = self.request.user
        
        # Admin users can see all course offerings
        if user.is_admin:
            return CourseOffering.objects.all()
        
        # Campus admins can see course offerings in their campus
        if user.is_campus_admin and user.campus:
            return CourseOffering.objects.filter(campus=user.campus)
        
        # Deans can see course offerings in their faculty
        if user.is_dean and user.faculty:
            return CourseOffering.objects.filter(course__department__faculty=user.faculty)
        
        # Department heads can see course offerings in their department
        if user.role == User.Role.DEAN and user.department:
            return CourseOffering.objects.filter(course__department=user.department)
        
        # Lecturers can see course offerings they teach
        if user.is_lecturer:
            return CourseOffering.objects.filter(lecturer=user)
        
        # Data entry officers can see course offerings they are assigned to
        if user.is_data_entry:
            return CourseOffering.objects.filter(data_entry_officer=user)
        
        # Students can see course offerings they are enrolled in
        if user.is_student:
            enrolled_offering_ids = user.enrollments.values_list('course_offering_id', flat=True)
            return CourseOffering.objects.filter(id__in=enrolled_offering_ids)
        
        # Other users can see all course offerings
        return CourseOffering.objects.all()
    
    def perform_create(self, serializer):
        course_offering = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.CREATE,
            content_type='CourseOffering',
            object_id=str(course_offering.id),
            object_repr=str(course_offering),
            action_details=f"Created course offering: {course_offering}"
        )
    
    def perform_update(self, serializer):
        course_offering = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.UPDATE,
            content_type='CourseOffering',
            object_id=str(course_offering.id),
            object_repr=str(course_offering),
            action_details=f"Updated course offering: {course_offering}"
        )
    
    def perform_destroy(self, instance):
        # Log the action before deleting
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.DELETE,
            content_type='CourseOffering',
            object_id=str(instance.id),
            object_repr=str(instance),
            action_details=f"Deleted course offering: {instance}"
        )
        
        instance.delete()

class EnrollmentViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing enrollments
    """
    queryset = Enrollment.objects.all()
    serializer_class = EnrollmentSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['student', 'course_offering', 'is_eligible_for_exam', 'is_repeating', 'is_withdrawn']
    search_fields = ['student__first_name', 'student__last_name', 'student__student_id']
    ordering_fields = ['student__last_name', 'course_offering__course__code']
    
    def get_queryset(self):
        user = self.request.user
        
        # Admin users can see all enrollments
        if user.is_admin:
            return Enrollment.objects.all()
        
        # Campus admins can see enrollments in their campus
        if user.is_campus_admin and user.campus:
            return Enrollment.objects.filter(course_offering__campus=user.campus)
        
        # Deans can see enrollments in their faculty
        if user.is_dean and user.faculty:
            return Enrollment.objects.filter(course_offering__course__department__faculty=user.faculty)
        
        # Department heads can see enrollments in their department
        if user.role == User.Role.DEAN and user.department:
            return Enrollment.objects.filter(course_offering__course__department=user.department)
        
        # Lecturers can see enrollments in courses they teach
        if user.is_lecturer:
            return Enrollment.objects.filter(course_offering__lecturer=user)
        
        # Data entry officers can see enrollments in courses they are assigned to
        if user.is_data_entry:
            return Enrollment.objects.filter(course_offering__data_entry_officer=user)
        
        # Students can see their own enrollments
        if user.is_student:
            return Enrollment.objects.filter(student=user)
        
        # Other users can't see any enrollments
        return Enrollment.objects.none()
    
    def perform_create(self, serializer):
        enrollment = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.CREATE,
            content_type='Enrollment',
            object_id=str(enrollment.id),
            object_repr=str(enrollment),
            action_details=f"Created enrollment: {enrollment}"
        )
    
    def perform_update(self, serializer):
        enrollment = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.UPDATE,
            content_type='Enrollment',
            object_id=str(enrollment.id),
            object_repr=str(enrollment),
            action_details=f"Updated enrollment: {enrollment}"
        )
    
    def perform_destroy(self, instance):
        # Log the action before deleting
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.DELETE,
            content_type='Enrollment',
            object_id=str(instance.id),
            object_repr=str(instance),
            action_details=f"Deleted enrollment: {instance}"
        )
        
        instance.delete()

class AttendanceRecordViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing attendance records
    """
    queryset = AttendanceRecord.objects.all()
    serializer_class = AttendanceRecordSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['enrollment__student', 'enrollment__course_offering', 'date', 'is_present']
    search_fields = ['enrollment__student__first_name', 'enrollment__student__last_name', 'enrollment__student__student_id']
    ordering_fields = ['date', 'enrollment__student__last_name']
    
    def get_queryset(self):
        user = self.request.user
        
        # Admin users can see all attendance records
        if user.is_admin:
            return AttendanceRecord.objects.all()
        
        # Campus admins can see attendance records in their campus
        if user.is_campus_admin and user.campus:
            return AttendanceRecord.objects.filter(enrollment__course_offering__campus=user.campus)
        
        # Deans can see attendance records in their faculty
        if user.is_dean and user.faculty:
            return AttendanceRecord.objects.filter(enrollment__course_offering__course__department__faculty=user.faculty)
        
        # Department heads can see attendance records in their department
        if user.role == User.Role.DEAN and user.department:
            return AttendanceRecord.objects.filter(enrollment__course_offering__course__department=user.department)
        
        # Lecturers can see attendance records in courses they teach
        if user.is_lecturer:
            return AttendanceRecord.objects.filter(enrollment__course_offering__lecturer=user)
        
        # Data entry officers can see attendance records in courses they are assigned to
        if user.is_data_entry:
            return AttendanceRecord.objects.filter(enrollment__course_offering__data_entry_officer=user)
        
        # Students can see their own attendance records
        if user.is_student:
            return AttendanceRecord.objects.filter(enrollment__student=user)
        
        # Other users can't see any attendance records
        return AttendanceRecord.objects.none()
    
    def perform_create(self, serializer):
        attendance = serializer.save(recorded_by=self.request.user)
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.CREATE,
            content_type='AttendanceRecord',
            object_id=str(attendance.id),
            object_repr=str(attendance),
            action_details=f"Created attendance record: {attendance}"
        )
    
    def perform_update(self, serializer):
        attendance = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.UPDATE,
            content_type='AttendanceRecord',
            object_id=str(attendance.id),
            object_repr=str(attendance),
            action_details=f"Updated attendance record: {attendance}"
        )
    
    def perform_destroy(self, instance):
        # Log the action before deleting
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.DELETE,
            content_type='AttendanceRecord',
            object_id=str(instance.id),
            object_repr=str(instance),
            action_details=f"Deleted attendance record: {instance}"
        )
        
        instance.delete()
    
    @action(detail=False, methods=['post'])
    def bulk_create(self, request):
        """
        Create attendance records in bulk for a course offering
        """
        serializer = BulkAttendanceSerializer(data=request.data)
        
        if serializer.is_valid():
            date = serializer.validated_data['date']
            course_offering_id = serializer.validated_data['course_offering_id']
            attendance_data = serializer.validated_data['attendance_data']
            
            try:
                course_offering = CourseOffering.objects.get(id=course_offering_id)
                
                # Check if user has permission to record attendance for this course
                user = request.user
                if not (user.is_admin or user.is_campus_admin or 
                        (user.is_lecturer and course_offering.lecturer == user) or
                        (user.is_data_entry and course_offering.data_entry_officer == user)):
                    return Response(
                        {"detail": "You do not have permission to record attendance for this course."},
                        status=status.HTTP_403_FORBIDDEN
                    )
                
                # Process attendance data
                with transaction.atomic():
                    created_count = 0
                    updated_count = 0
                    
                    for attendance_item in attendance_data:
                        for student_id, is_present in attendance_item.items():
                            try:
                                enrollment = Enrollment.objects.get(
                                    student_id=student_id,
                                    course_offering=course_offering
                                )
                                
                                # Check if attendance record already exists
                                attendance, created = AttendanceRecord.objects.update_or_create(
                                    enrollment=enrollment,
                                    date=date,
                                    defaults={
                                        'is_present': is_present,
                                        'recorded_by': user
                                    }
                                )
                                
                                if created:
                                    created_count += 1
                                else:
                                    updated_count += 1
                                    
                            except Enrollment.DoesNotExist:
                                continue
                    
                    # Log the action
                    AuditLog.objects.create(
                        user=user,
                        action_type=AuditLog.ActionType.CREATE,
                        content_type='AttendanceRecord',
                        object_id=str(course_offering.id),
                        object_repr=str(course_offering),
                        action_details=f"Bulk created/updated attendance records for {course_offering} on {date}. Created: {created_count}, Updated: {updated_count}"
                    )
                    
                    return Response({
                        "detail": f"Attendance records processed successfully. Created: {created_count}, Updated: {updated_count}",
                        "created": created_count,
                        "updated": updated_count
                    })
                    
            except CourseOffering.DoesNotExist:
                return Response(
                    {"detail": "Course offering not found."},
                    status=status.HTTP_404_NOT_FOUND
                )
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)