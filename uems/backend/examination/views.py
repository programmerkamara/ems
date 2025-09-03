from rest_framework import viewsets, permissions, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.db import transaction
from django.utils import timezone
from .models import (
    Grade, GradeChangeRequest, ExamTimetable, ExamSession,
    ResultVerification, SemesterResult, AuditLog
)
from .serializers import (
    GradeSerializer, CAGradeSubmissionSerializer, ExamGradeSubmissionSerializer,
    SpecialGradeSubmissionSerializer, GradeValidationSerializer, GradeApprovalSerializer,
    GradePublishSerializer, GradeChangeRequestSerializer, GradeChangeReviewSerializer,
    ExamTimetableSerializer, ExamSessionSerializer, ResultVerificationSerializer,
    SemesterResultSerializer, AuditLogSerializer
)
from core.models import CourseOffering, Enrollment
from users.models import User

class GradeViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing grades
    """
    queryset = Grade.objects.all()
    serializer_class = GradeSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = [
        'enrollment__student', 'enrollment__course_offering', 
        'is_validated', 'is_approved', 'is_published', 'special_status'
    ]
    search_fields = [
        'enrollment__student__first_name', 'enrollment__student__last_name', 
        'enrollment__student__student_id', 'enrollment__course_offering__course__code'
    ]
    ordering_fields = [
        'enrollment__student__last_name', 'enrollment__course_offering__course__code',
        'total_score', 'letter_grade'
    ]
    
    def get_queryset(self):
        user = self.request.user
        
        # Admin users can see all grades
        if user.is_admin:
            return Grade.objects.all()
        
        # Campus admins can see grades in their campus
        if user.is_campus_admin and user.campus:
            return Grade.objects.filter(enrollment__course_offering__campus=user.campus)
        
        # Quality assurance officers can see all grades for validation
        if user.is_quality_assurance:
            return Grade.objects.all()
        
        # Deans can see grades in their faculty
        if user.is_dean and user.faculty:
            return Grade.objects.filter(enrollment__course_offering__course__department__faculty=user.faculty)
        
        # Department heads can see grades in their department
        if user.role == User.Role.DEAN and user.department:
            return Grade.objects.filter(enrollment__course_offering__course__department=user.department)
        
        # Lecturers can see grades in courses they teach
        if user.is_lecturer:
            return Grade.objects.filter(enrollment__course_offering__lecturer=user)
        
        # Data entry officers can see grades in courses they are assigned to
        if user.is_data_entry:
            return Grade.objects.filter(enrollment__course_offering__data_entry_officer=user)
        
        # Students can see their own published grades
        if user.is_student:
            return Grade.objects.filter(enrollment__student=user, is_published=True)
        
        # External verifiers can see all published grades
        if user.is_external_verifier:
            return Grade.objects.filter(is_published=True)
        
        # Other users can't see any grades
        return Grade.objects.none()
    
    def get_serializer_class(self):
        if self.action == 'submit_ca_grades':
            return CAGradeSubmissionSerializer
        elif self.action == 'submit_exam_grades':
            return ExamGradeSubmissionSerializer
        elif self.action == 'submit_special_grades':
            return SpecialGradeSubmissionSerializer
        elif self.action == 'validate':
            return GradeValidationSerializer
        elif self.action == 'approve':
            return GradeApprovalSerializer
        elif self.action == 'publish':
            return GradePublishSerializer
        return GradeSerializer
    
    @action(detail=False, methods=['post'])
    def submit_ca_grades(self, request):
        """
        Submit continuous assessment grades (20%)
        """
        user = request.user
        
        # Check if user has permission to submit CA grades
        if not (user.is_admin or user.is_lecturer):
            return Response(
                {"detail": "You do not have permission to submit CA grades."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        serializer = self.get_serializer(data=request.data, many=True)
        
        if serializer.is_valid():
            with transaction.atomic():
                grades = []
                for item in serializer.validated_data:
                    enrollment = item['enrollment']
                    ca_score = item['ca_score']
                    
                    # Check if user is the lecturer for this course
                    if not user.is_admin and enrollment.course_offering.lecturer != user:
                        return Response(
                            {"detail": f"You are not the lecturer for {enrollment.course_offering}."},
                            status=status.HTTP_403_FORBIDDEN
                        )
                    
                    # Check if CA submission window is open
                    if (enrollment.course_offering.ca_submission_start and 
                        enrollment.course_offering.ca_submission_end and
                        (timezone.now() < enrollment.course_offering.ca_submission_start or 
                         timezone.now() > enrollment.course_offering.ca_submission_end)):
                        return Response(
                            {"detail": f"CA grade submission window is not open for {enrollment.course_offering}."},
                            status=status.HTTP_403_FORBIDDEN
                        )
                    
                    # Create or update grade
                    grade, created = Grade.objects.update_or_create(
                        enrollment=enrollment,
                        defaults={
                            'ca_score': ca_score,
                            'ca_submitted_by': user,
                            'ca_submitted_at': timezone.now(),
                            'ca_last_modified_by': user,
                            'ca_last_modified_at': timezone.now()
                        }
                    )
                    grades.append(grade)
                
                # Update course offering status
                if grades:
                    course_offering = grades[0].enrollment.course_offering
                    course_offering.ca_grades_submitted = True
                    course_offering.save()
                
                # Log the action
                AuditLog.objects.create(
                    user=user,
                    action_type=AuditLog.ActionType.SUBMIT,
                    content_type='Grade',
                    object_id=str(course_offering.id),
                    object_repr=str(course_offering),
                    action_details=f"Submitted CA grades for {course_offering}. Count: {len(grades)}"
                )
                
                return Response({
                    "detail": f"CA grades submitted successfully. Count: {len(grades)}",
                    "count": len(grades)
                })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['post'])
    def submit_exam_grades(self, request):
        """
        Submit exam grades (80%)
        """
        user = request.user
        
        # Check if user has permission to submit exam grades
        if not (user.is_admin or user.is_data_entry):
            return Response(
                {"detail": "You do not have permission to submit exam grades."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        serializer = self.get_serializer(data=request.data, many=True)
        
        if serializer.is_valid():
            with transaction.atomic():
                grades = []
                for item in serializer.validated_data:
                    enrollment = item['enrollment']
                    exam_score = item['exam_score']
                    special_status = item['special_status']
                    
                    # Check if user is the data entry officer for this course
                    if not user.is_admin and enrollment.course_offering.data_entry_officer != user:
                        return Response(
                            {"detail": f"You are not the data entry officer for {enrollment.course_offering}."},
                            status=status.HTTP_403_FORBIDDEN
                        )
                    
                    # Check if exam submission window is open
                    if (enrollment.course_offering.exam_submission_start and 
                        enrollment.course_offering.exam_submission_end and
                        (timezone.now() < enrollment.course_offering.exam_submission_start or 
                         timezone.now() > enrollment.course_offering.exam_submission_end)):
                        return Response(
                            {"detail": f"Exam grade submission window is not open for {enrollment.course_offering}."},
                            status=status.HTTP_403_FORBIDDEN
                        )
                    
                    # Check if student is eligible for exam
                    if not enrollment.is_eligible_for_exam and special_status == Grade.SpecialGradeStatus.NONE:
                        return Response(
                            {"detail": f"Student {enrollment.student} is not eligible for exam in {enrollment.course_offering}."},
                            status=status.HTTP_400_BAD_REQUEST
                        )
                    
                    # Create or update grade
                    try:
                        grade = Grade.objects.get(enrollment=enrollment)
                        
                        if special_status != Grade.SpecialGradeStatus.NONE:
                            grade.special_status = special_status
                            grade.exam_score = None
                        else:
                            grade.exam_score = exam_score
                            grade.special_status = Grade.SpecialGradeStatus.NONE
                        
                        grade.exam_submitted_by = user
                        grade.exam_submitted_at = timezone.now()
                        grade.exam_last_modified_by = user
                        grade.exam_last_modified_at = timezone.now()
                        grade.save()
                        
                    except Grade.DoesNotExist:
                        # Create new grade
                        if special_status != Grade.SpecialGradeStatus.NONE:
                            grade = Grade.objects.create(
                                enrollment=enrollment,
                                special_status=special_status,
                                exam_submitted_by=user,
                                exam_submitted_at=timezone.now(),
                                exam_last_modified_by=user,
                                exam_last_modified_at=timezone.now()
                            )
                        else:
                            grade = Grade.objects.create(
                                enrollment=enrollment,
                                exam_score=exam_score,
                                exam_submitted_by=user,
                                exam_submitted_at=timezone.now(),
                                exam_last_modified_by=user,
                                exam_last_modified_at=timezone.now()
                            )
                    
                    grades.append(grade)
                
                # Update course offering status
                if grades:
                    course_offering = grades[0].enrollment.course_offering
                    course_offering.exam_grades_submitted = True
                    course_offering.save()
                
                # Log the action
                AuditLog.objects.create(
                    user=user,
                    action_type=AuditLog.ActionType.SUBMIT,
                    content_type='Grade',
                    object_id=str(course_offering.id),
                    object_repr=str(course_offering),
                    action_details=f"Submitted exam grades for {course_offering}. Count: {len(grades)}"
                )
                
                return Response({
                    "detail": f"Exam grades submitted successfully. Count: {len(grades)}",
                    "count": len(grades)
                })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['post'])
    def submit_special_grades(self, request):
        """
        Submit special grades (Incomplete, Deferred, Reference, Withdrawn)
        """
        user = request.user
        
        # Check if user has permission to submit special grades
        if not (user.is_admin or user.is_lecturer or user.is_data_entry):
            return Response(
                {"detail": "You do not have permission to submit special grades."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        serializer = self.get_serializer(data=request.data, many=True)
        
        if serializer.is_valid():
            with transaction.atomic():
                grades = []
                for item in serializer.validated_data:
                    enrollment = item['enrollment']
                    special_status = item['special_status']
                    
                    # Check if user has permission for this course
                    if not user.is_admin and enrollment.course_offering.lecturer != user and enrollment.course_offering.data_entry_officer != user:
                        return Response(
                            {"detail": f"You do not have permission for {enrollment.course_offering}."},
                            status=status.HTTP_403_FORBIDDEN
                        )
                    
                    # Create or update grade
                    grade, created = Grade.objects.update_or_create(
                        enrollment=enrollment,
                        defaults={
                            'special_status': special_status,
                            'ca_score': None,
                            'exam_score': None,
                            'ca_last_modified_by': user,
                            'ca_last_modified_at': timezone.now(),
                            'exam_last_modified_by': user,
                            'exam_last_modified_at': timezone.now()
                        }
                    )
                    grades.append(grade)
                
                # Log the action
                if grades:
                    course_offering = grades[0].enrollment.course_offering
                    AuditLog.objects.create(
                        user=user,
                        action_type=AuditLog.ActionType.SUBMIT,
                        content_type='Grade',
                        object_id=str(course_offering.id),
                        object_repr=str(course_offering),
                        action_details=f"Submitted special grades for {course_offering}. Count: {len(grades)}"
                    )
                
                return Response({
                    "detail": f"Special grades submitted successfully. Count: {len(grades)}",
                    "count": len(grades)
                })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['post'])
    def validate(self, request, pk=None):
        """
        Validate a grade
        """
        user = request.user
        
        # Check if user has permission to validate grades
        if not (user.is_admin or user.is_quality_assurance):
            return Response(
                {"detail": "You do not have permission to validate grades."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        grade = self.get_object()
        serializer = self.get_serializer(grade, data=request.data)
        
        if serializer.is_valid():
            is_validated = serializer.validated_data['is_validated']
            
            if is_validated:
                grade.is_validated = True
                grade.validated_by = user
                grade.validated_at = timezone.now()
                grade.save()
                
                # Update course offering status
                course_offering = grade.enrollment.course_offering
                all_validated = all(g.is_validated for g in Grade.objects.filter(enrollment__course_offering=course_offering))
                if all_validated:
                    course_offering.grades_validated = True
                    course_offering.save()
                
                # Log the action
                AuditLog.objects.create(
                    user=user,
                    action_type=AuditLog.ActionType.VALIDATE,
                    content_type='Grade',
                    object_id=str(grade.id),
                    object_repr=str(grade),
                    action_details=f"Validated grade for {grade.enrollment.student} in {grade.enrollment.course_offering}"
                )
                
                return Response({"detail": "Grade validated successfully."})
            else:
                grade.is_validated = False
                grade.validated_by = None
                grade.validated_at = None
                grade.save()
                
                # Update course offering status
                course_offering = grade.enrollment.course_offering
                course_offering.grades_validated = False
                course_offering.save()
                
                # Log the action
                AuditLog.objects.create(
                    user=user,
                    action_type=AuditLog.ActionType.VALIDATE,
                    content_type='Grade',
                    object_id=str(grade.id),
                    object_repr=str(grade),
                    action_details=f"Unvalidated grade for {grade.enrollment.student} in {grade.enrollment.course_offering}"
                )
                
                return Response({"detail": "Grade validation removed."})
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        """
        Approve a grade
        """
        user = request.user
        
        # Check if user has permission to approve grades
        if not (user.is_admin or user.is_dean):
            return Response(
                {"detail": "You do not have permission to approve grades."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        grade = self.get_object()
        
        # Check if grade is validated
        if not grade.is_validated:
            return Response(
                {"detail": "Grade must be validated before approval."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        serializer = self.get_serializer(grade, data=request.data)
        
        if serializer.is_valid():
            is_approved = serializer.validated_data['is_approved']
            
            if is_approved:
                grade.is_approved = True
                grade.approved_by = user
                grade.approved_at = timezone.now()
                grade.save()
                
                # Update course offering status
                course_offering = grade.enrollment.course_offering
                all_approved = all(g.is_approved for g in Grade.objects.filter(enrollment__course_offering=course_offering))
                if all_approved:
                    course_offering.grades_approved = True
                    course_offering.save()
                
                # Log the action
                AuditLog.objects.create(
                    user=user,
                    action_type=AuditLog.ActionType.APPROVE,
                    content_type='Grade',
                    object_id=str(grade.id),
                    object_repr=str(grade),
                    action_details=f"Approved grade for {grade.enrollment.student} in {grade.enrollment.course_offering}"
                )
                
                return Response({"detail": "Grade approved successfully."})
            else:
                grade.is_approved = False
                grade.approved_by = None
                grade.approved_at = None
                grade.save()
                
                # Update course offering status
                course_offering = grade.enrollment.course_offering
                course_offering.grades_approved = False
                course_offering.save()
                
                # Log the action
                AuditLog.objects.create(
                    user=user,
                    action_type=AuditLog.ActionType.APPROVE,
                    content_type='Grade',
                    object_id=str(grade.id),
                    object_repr=str(grade),
                    action_details=f"Unapproved grade for {grade.enrollment.student} in {grade.enrollment.course_offering}"
                )
                
                return Response({"detail": "Grade approval removed."})
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['post'])
    def publish(self, request, pk=None):
        """
        Publish a grade
        """
        user = request.user
        
        # Check if user has permission to publish grades
        if not (user.is_admin or user.is_campus_admin):
            return Response(
                {"detail": "You do not have permission to publish grades."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        grade = self.get_object()
        
        # Check if grade is approved
        if not grade.is_approved:
            return Response(
                {"detail": "Grade must be approved before publishing."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        serializer = self.get_serializer(grade, data=request.data)
        
        if serializer.is_valid():
            is_published = serializer.validated_data['is_published']
            
            if is_published:
                grade.is_published = True
                grade.published_at = timezone.now()
                grade.save()
                
                # Update course offering status
                course_offering = grade.enrollment.course_offering
                all_published = all(g.is_published for g in Grade.objects.filter(enrollment__course_offering=course_offering))
                if all_published:
                    course_offering.grades_published = True
                    course_offering.save()
                
                # Log the action
                AuditLog.objects.create(
                    user=user,
                    action_type=AuditLog.ActionType.PUBLISH,
                    content_type='Grade',
                    object_id=str(grade.id),
                    object_repr=str(grade),
                    action_details=f"Published grade for {grade.enrollment.student} in {grade.enrollment.course_offering}"
                )
                
                return Response({"detail": "Grade published successfully."})
            else:
                grade.is_published = False
                grade.published_at = None
                grade.save()
                
                # Update course offering status
                course_offering = grade.enrollment.course_offering
                course_offering.grades_published = False
                course_offering.save()
                
                # Log the action
                AuditLog.objects.create(
                    user=user,
                    action_type=AuditLog.ActionType.PUBLISH,
                    content_type='Grade',
                    object_id=str(grade.id),
                    object_repr=str(grade),
                    action_details=f"Unpublished grade for {grade.enrollment.student} in {grade.enrollment.course_offering}"
                )
                
                return Response({"detail": "Grade unpublished."})
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['post'])
    def bulk_validate(self, request):
        """
        Validate grades in bulk for a course offering
        """
        user = request.user
        
        # Check if user has permission to validate grades
        if not (user.is_admin or user.is_quality_assurance):
            return Response(
                {"detail": "You do not have permission to validate grades."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        course_offering_id = request.data.get('course_offering_id')
        
        if not course_offering_id:
            return Response(
                {"detail": "Course offering ID is required."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            course_offering = CourseOffering.objects.get(id=course_offering_id)
            
            with transaction.atomic():
                grades = Grade.objects.filter(enrollment__course_offering=course_offering)
                count = grades.count()
                
                if count == 0:
                    return Response(
                        {"detail": "No grades found for this course offering."},
                        status=status.HTTP_404_NOT_FOUND
                    )
                
                grades.update(
                    is_validated=True,
                    validated_by=user,
                    validated_at=timezone.now()
                )
                
                # Update course offering status
                course_offering.grades_validated = True
                course_offering.save()
                
                # Log the action
                AuditLog.objects.create(
                    user=user,
                    action_type=AuditLog.ActionType.VALIDATE,
                    content_type='CourseOffering',
                    object_id=str(course_offering.id),
                    object_repr=str(course_offering),
                    action_details=f"Bulk validated {count} grades for {course_offering}"
                )
                
                return Response({
                    "detail": f"Validated {count} grades successfully.",
                    "count": count
                })
                
        except CourseOffering.DoesNotExist:
            return Response(
                {"detail": "Course offering not found."},
                status=status.HTTP_404_NOT_FOUND
            )
    
    @action(detail=False, methods=['post'])
    def bulk_approve(self, request):
        """
        Approve grades in bulk for a course offering
        """
        user = request.user
        
        # Check if user has permission to approve grades
        if not (user.is_admin or user.is_dean):
            return Response(
                {"detail": "You do not have permission to approve grades."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        course_offering_id = request.data.get('course_offering_id')
        
        if not course_offering_id:
            return Response(
                {"detail": "Course offering ID is required."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            course_offering = CourseOffering.objects.get(id=course_offering_id)
            
            # Check if all grades are validated
            if not all(g.is_validated for g in Grade.objects.filter(enrollment__course_offering=course_offering)):
                return Response(
                    {"detail": "All grades must be validated before bulk approval."},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            with transaction.atomic():
                grades = Grade.objects.filter(
                    enrollment__course_offering=course_offering,
                    is_validated=True
                )
                count = grades.count()
                
                if count == 0:
                    return Response(
                        {"detail": "No validated grades found for this course offering."},
                        status=status.HTTP_404_NOT_FOUND
                    )
                
                grades.update(
                    is_approved=True,
                    approved_by=user,
                    approved_at=timezone.now()
                )
                
                # Update course offering status
                course_offering.grades_approved = True
                course_offering.save()
                
                # Log the action
                AuditLog.objects.create(
                    user=user,
                    action_type=AuditLog.ActionType.APPROVE,
                    content_type='CourseOffering',
                    object_id=str(course_offering.id),
                    object_repr=str(course_offering),
                    action_details=f"Bulk approved {count} grades for {course_offering}"
                )
                
                return Response({
                    "detail": f"Approved {count} grades successfully.",
                    "count": count
                })
                
        except CourseOffering.DoesNotExist:
            return Response(
                {"detail": "Course offering not found."},
                status=status.HTTP_404_NOT_FOUND
            )
    
    @action(detail=False, methods=['post'])
    def bulk_publish(self, request):
        """
        Publish grades in bulk for a course offering
        """
        user = request.user
        
        # Check if user has permission to publish grades
        if not (user.is_admin or user.is_campus_admin):
            return Response(
                {"detail": "You do not have permission to publish grades."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        course_offering_id = request.data.get('course_offering_id')
        
        if not course_offering_id:
            return Response(
                {"detail": "Course offering ID is required."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            course_offering = CourseOffering.objects.get(id=course_offering_id)
            
            # Check if all grades are approved
            if not all(g.is_approved for g in Grade.objects.filter(enrollment__course_offering=course_offering)):
                return Response(
                    {"detail": "All grades must be approved before bulk publishing."},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            with transaction.atomic():
                grades = Grade.objects.filter(
                    enrollment__course_offering=course_offering,
                    is_approved=True
                )
                count = grades.count()
                
                if count == 0:
                    return Response(
                        {"detail": "No approved grades found for this course offering."},
                        status=status.HTTP_404_NOT_FOUND
                    )
                
                grades.update(
                    is_published=True,
                    published_at=timezone.now()
                )
                
                # Update course offering status
                course_offering.grades_published = True
                course_offering.save()
                
                # Log the action
                AuditLog.objects.create(
                    user=user,
                    action_type=AuditLog.ActionType.PUBLISH,
                    content_type='CourseOffering',
                    object_id=str(course_offering.id),
                    object_repr=str(course_offering),
                    action_details=f"Bulk published {count} grades for {course_offering}"
                )
                
                return Response({
                    "detail": f"Published {count} grades successfully.",
                    "count": count
                })
                
        except CourseOffering.DoesNotExist:
            return Response(
                {"detail": "Course offering not found."},
                status=status.HTTP_404_NOT_FOUND
            )

class GradeChangeRequestViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing grade change requests
    """
    queryset = GradeChangeRequest.objects.all()
    serializer_class = GradeChangeRequestSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['grade__enrollment__student', 'grade__enrollment__course_offering', 'status', 'requested_by']
    search_fields = [
        'grade__enrollment__student__first_name', 'grade__enrollment__student__last_name',
        'grade__enrollment__student__student_id', 'grade__enrollment__course_offering__course__code'
    ]
    ordering_fields = ['requested_at', 'reviewed_at', 'status']
    
    def get_queryset(self):
        user = self.request.user
        
        # Admin users can see all grade change requests
        if user.is_admin:
            return GradeChangeRequest.objects.all()
        
        # Campus admins can see grade change requests in their campus
        if user.is_campus_admin and user.campus:
            return GradeChangeRequest.objects.filter(grade__enrollment__course_offering__campus=user.campus)
        
        # Quality assurance officers can see all grade change requests
        if user.is_quality_assurance:
            return GradeChangeRequest.objects.all()
        
        # Deans can see grade change requests in their faculty
        if user.is_dean and user.faculty:
            return GradeChangeRequest.objects.filter(grade__enrollment__course_offering__course__department__faculty=user.faculty)
        
        # Department heads can see grade change requests in their department
        if user.role == User.Role.DEAN and user.department:
            return GradeChangeRequest.objects.filter(grade__enrollment__course_offering__course__department=user.department)
        
        # Lecturers can see grade change requests for courses they teach
        if user.is_lecturer:
            return GradeChangeRequest.objects.filter(
                grade__enrollment__course_offering__lecturer=user
            ) | GradeChangeRequest.objects.filter(requested_by=user)
        
        # Data entry officers can see grade change requests for courses they are assigned to
        if user.is_data_entry:
            return GradeChangeRequest.objects.filter(
                grade__enrollment__course_offering__data_entry_officer=user
            ) | GradeChangeRequest.objects.filter(requested_by=user)
        
        # Other users can see grade change requests they created
        return GradeChangeRequest.objects.filter(requested_by=user)
    
    def get_serializer_class(self):
        if self.action == 'review':
            return GradeChangeReviewSerializer
        return GradeChangeRequestSerializer
    
    def perform_create(self, serializer):
        serializer.save(requested_by=self.request.user)
        
        # Log the action
        request = serializer.instance
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.CREATE,
            content_type='GradeChangeRequest',
            object_id=str(request.id),
            object_repr=str(request),
            action_details=f"Created grade change request for {request.grade}"
        )
    
    @action(detail=True, methods=['post'])
    def review(self, request, pk=None):
        """
        Review a grade change request
        """
        user = request.user
        
        # Check if user has permission to review grade change requests
        if not (user.is_admin or user.is_quality_assurance or user.is_dean):
            return Response(
                {"detail": "You do not have permission to review grade change requests."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        change_request = self.get_object()
        serializer = self.get_serializer(change_request, data=request.data)
        
        if serializer.is_valid():
            review_status = serializer.validated_data['status']
            review_comments = serializer.validated_data.get('review_comments', '')
            
            with transaction.atomic():
                # Update the change request
                change_request.status = review_status
                change_request.reviewed_by = user
                change_request.reviewed_at = timezone.now()
                change_request.review_comments = review_comments
                change_request.save()
                
                # If approved, apply the changes to the grade
                if review_status == GradeChangeRequest.RequestStatus.APPROVED:
                    grade = change_request.grade
                    
                    if change_request.change_ca_score and change_request.new_ca_score is not None:
                        grade.ca_score = change_request.new_ca_score
                        grade.ca_last_modified_by = user
                        grade.ca_last_modified_at = timezone.now()
                    
                    if change_request.change_exam_score and change_request.new_exam_score is not None:
                        grade.exam_score = change_request.new_exam_score
                        grade.exam_last_modified_by = user
                        grade.exam_last_modified_at = timezone.now()
                    
                    if change_request.change_special_status and change_request.new_special_status:
                        grade.special_status = change_request.new_special_status
                        
                        # If changing to a special status, clear scores
                        if change_request.new_special_status != Grade.SpecialGradeStatus.NONE:
                            grade.ca_score = None
                            grade.exam_score = None
                    
                    # Reset validation and approval status
                    grade.is_validated = False
                    grade.validated_by = None
                    grade.validated_at = None
                    grade.is_approved = False
                    grade.approved_by = None
                    grade.approved_at = None
                    grade.is_published = False
                    grade.published_at = None
                    
                    grade.save()
                    
                    # Update course offering status
                    course_offering = grade.enrollment.course_offering
                    course_offering.grades_validated = False
                    course_offering.grades_approved = False
                    course_offering.grades_published = False
                    course_offering.save()
                
                # Log the action
                action_details = f"Reviewed grade change request for {change_request.grade}. Status: {change_request.get_status_display()}"
                if review_comments:
                    action_details += f". Comments: {review_comments}"
                
                AuditLog.objects.create(
                    user=user,
                    action_type=AuditLog.ActionType.UPDATE,
                    content_type='GradeChangeRequest',
                    object_id=str(change_request.id),
                    object_repr=str(change_request),
                    action_details=action_details
                )
                
                return Response({
                    "detail": f"Grade change request reviewed successfully. Status: {change_request.get_status_display()}"
                })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class ExamTimetableViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing exam timetables
    """
    queryset = ExamTimetable.objects.all()
    serializer_class = ExamTimetableSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['semester', 'campus', 'is_published']
    search_fields = ['title', 'description']
    ordering_fields = ['start_date', 'end_date', 'created_at']
    
    def get_queryset(self):
        user = self.request.user
        
        # Students can only see published timetables
        if user.is_student:
            return ExamTimetable.objects.filter(is_published=True)
        
        # Admin users can see all timetables
        if user.is_admin:
            return ExamTimetable.objects.all()
        
        # Campus admins can see timetables in their campus
        if user.is_campus_admin and user.campus:
            return ExamTimetable.objects.filter(campus=user.campus)
        
        # Other users can see all timetables
        return ExamTimetable.objects.all()
    
    def perform_create(self, serializer):
        timetable = serializer.save(created_by=self.request.user)
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.CREATE,
            content_type='ExamTimetable',
            object_id=str(timetable.id),
            object_repr=str(timetable),
            action_details=f"Created exam timetable: {timetable.title}"
        )
    
    def perform_update(self, serializer):
        timetable = serializer.save()
        
        # If publishing, set published_at
        if 'is_published' in serializer.validated_data and serializer.validated_data['is_published'] and not timetable.published_at:
            timetable.published_at = timezone.now()
            timetable.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.UPDATE,
            content_type='ExamTimetable',
            object_id=str(timetable.id),
            object_repr=str(timetable),
            action_details=f"Updated exam timetable: {timetable.title}"
        )
    
    def perform_destroy(self, instance):
        # Log the action before deleting
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.DELETE,
            content_type='ExamTimetable',
            object_id=str(instance.id),
            object_repr=str(instance),
            action_details=f"Deleted exam timetable: {instance.title}"
        )
        
        instance.delete()
    
    @action(detail=True, methods=['post'])
    def publish(self, request, pk=None):
        """
        Publish an exam timetable
        """
        user = request.user
        
        # Check if user has permission to publish timetables
        if not (user.is_admin or user.is_campus_admin):
            return Response(
                {"detail": "You do not have permission to publish exam timetables."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        timetable = self.get_object()
        timetable.is_published = True
        timetable.published_at = timezone.now()
        timetable.save()
        
        # Log the action
        AuditLog.objects.create(
            user=user,
            action_type=AuditLog.ActionType.PUBLISH,
            content_type='ExamTimetable',
            object_id=str(timetable.id),
            object_repr=str(timetable),
            action_details=f"Published exam timetable: {timetable.title}"
        )
        
        return Response({"detail": "Exam timetable published successfully."})

class ExamSessionViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing exam sessions
    """
    queryset = ExamSession.objects.all()
    serializer_class = ExamSessionSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['timetable', 'course_offering', 'date']
    search_fields = ['venue', 'course_offering__course__code', 'course_offering__course__title']
    ordering_fields = ['date', 'start_time', 'end_time']
    
    def get_queryset(self):
        user = self.request.user
        
        # Students can only see sessions for published timetables and their enrolled courses
        if user.is_student:
            enrolled_course_ids = user.enrollments.values_list('course_offering_id', flat=True)
            return ExamSession.objects.filter(
                timetable__is_published=True,
                course_offering__id__in=enrolled_course_ids
            )
        
        # Lecturers can see sessions for their courses
        if user.is_lecturer:
            return ExamSession.objects.filter(course_offering__lecturer=user)
        
        # Invigilators can see sessions they are assigned to
        if user.role in [User.Role.LECTURER, User.Role.DATA_ENTRY]:
            return ExamSession.objects.filter(invigilators=user)
        
        # Admin users can see all sessions
        if user.is_admin:
            return ExamSession.objects.all()
        
        # Campus admins can see sessions in their campus
        if user.is_campus_admin and user.campus:
            return ExamSession.objects.filter(timetable__campus=user.campus)
        
        # Other users can see all sessions
        return ExamSession.objects.all()
    
    def perform_create(self, serializer):
        session = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.CREATE,
            content_type='ExamSession',
            object_id=str(session.id),
            object_repr=str(session),
            action_details=f"Created exam session: {session}"
        )
    
    def perform_update(self, serializer):
        session = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.UPDATE,
            content_type='ExamSession',
            object_id=str(session.id),
            object_repr=str(session),
            action_details=f"Updated exam session: {session}"
        )
    
    def perform_destroy(self, instance):
        # Log the action before deleting
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.DELETE,
            content_type='ExamSession',
            object_id=str(instance.id),
            object_repr=str(instance),
            action_details=f"Deleted exam session: {instance}"
        )
        
        instance.delete()

class ResultVerificationViewSet(viewsets.ModelViewSet):
    """
    API endpoint for verifying results
    """
    queryset = ResultVerification.objects.all()
    serializer_class = ResultVerificationSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['grade', 'verification_code', 'is_valid', 'verified_by']
    ordering_fields = ['verified_at']
    
    def create(self, request, *args, **kwargs):
        """
        Verify a result using a verification code
        """
        verification_code = request.data.get('verification_code')
        
        if not verification_code:
            return Response(
                {"detail": "Verification code is required."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            grade = Grade.objects.get(verification_code=verification_code)
            
            # Create verification record
            verification = ResultVerification.objects.create(
                grade=grade,
                verification_code=verification_code,
                ip_address=request.META.get('REMOTE_ADDR', ''),
                user_agent=request.META.get('HTTP_USER_AGENT', ''),
                verified_by=request.user if not request.user.is_anonymous else None,
                is_valid=True
            )
            
            # Log the action
            AuditLog.objects.create(
                user=request.user,
                action_type=AuditLog.ActionType.VERIFY,
                content_type='Grade',
                object_id=str(grade.id),
                object_repr=str(grade),
                action_details=f"Verified result for {grade.enrollment.student} in {grade.enrollment.course_offering}"
            )
            
            serializer = self.get_serializer(verification)
            return Response(serializer.data)
            
        except Grade.DoesNotExist:
            # Create invalid verification record
            verification = ResultVerification.objects.create(
                grade=None,
                verification_code=verification_code,
                ip_address=request.META.get('REMOTE_ADDR', ''),
                user_agent=request.META.get('HTTP_USER_AGENT', ''),
                verified_by=request.user if not request.user.is_anonymous else None,
                is_valid=False
            )
            
            # Log the action
            AuditLog.objects.create(
                user=request.user,
                action_type=AuditLog.ActionType.VERIFY,
                content_type='ResultVerification',
                object_id=str(verification.id),
                object_repr=str(verification),
                action_details=f"Invalid result verification attempt with code: {verification_code}"
            )
            
            return Response(
                {"detail": "Invalid verification code."},
                status=status.HTTP_404_NOT_FOUND
            )

class SemesterResultViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing semester results
    """
    queryset = SemesterResult.objects.all()
    serializer_class = SemesterResultSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['student', 'semester', 'program', 'is_published']
    search_fields = ['student__first_name', 'student__last_name', 'student__student_id']
    ordering_fields = ['semester', 'semester_gpa', 'cumulative_gpa']
    
    def get_queryset(self):
        user = self.request.user
        
        # Students can only see their own published results
        if user.is_student:
            return SemesterResult.objects.filter(student=user, is_published=True)
        
        # Admin users can see all results
        if user.is_admin:
            return SemesterResult.objects.all()
        
        # Campus admins can see results in their campus
        if user.is_campus_admin and user.campus:
            return SemesterResult.objects.filter(student__campus=user.campus)
        
        # Deans can see results in their faculty
        if user.is_dean and user.faculty:
            return SemesterResult.objects.filter(student__faculty=user.faculty)
        
        # Department heads can see results in their department
        if user.role == User.Role.DEAN and user.department:
            return SemesterResult.objects.filter(student__department=user.department)
        
        # External verifiers can see all published results
        if user.is_external_verifier:
            return SemesterResult.objects.filter(is_published=True)
        
        # Other users can't see any results
        return SemesterResult.objects.none()
    
    @action(detail=False, methods=['post'])
    def generate(self, request):
        """
        Generate semester results for students
        """
        user = request.user
        
        # Check if user has permission to generate results
        if not (user.is_admin or user.is_campus_admin):
            return Response(
                {"detail": "You do not have permission to generate semester results."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        semester_id = request.data.get('semester_id')
        program_id = request.data.get('program_id')
        
        if not semester_id or not program_id:
            return Response(
                {"detail": "Semester ID and Program ID are required."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            from core.models import Semester, Program
            from django.db.models import Sum, F
            
            semester = Semester.objects.get(id=semester_id)
            program = Program.objects.get(id=program_id)
            
            # Get all students in the program
            students = User.objects.filter(
                role=User.Role.STUDENT,
                enrollments__course_offering__semester=semester,
                enrollments__course_offering__course__programs=program
            ).distinct()
            
            results_count = 0
            
            with transaction.atomic():
                for student in students:
                    # Get all grades for this student in this semester
                    grades = Grade.objects.filter(
                        enrollment__student=student,
                        enrollment__course_offering__semester=semester,
                        enrollment__course_offering__course__programs=program,
                        is_approved=True
                    )
                    
                    if not grades.exists():
                        continue
                    
                    # Calculate semester GPA
                    total_credit_hours = sum(g.enrollment.course_offering.course.credit_hours for g in grades if g.grade_point is not None)
                    total_grade_points = sum((g.grade_point or 0) * g.enrollment.course_offering.course.credit_hours for g in grades)
                    
                    semester_gpa = total_grade_points / total_credit_hours if total_credit_hours > 0 else 0
                    
                    # Get previous semester results for cumulative GPA
                    previous_results = SemesterResult.objects.filter(
                        student=student,
                        program=program,
                        semester__academic_year__start_date__lt=semester.academic_year.start_date
                    ).order_by('-semester__academic_year__start_date', '-semester__start_date').first()
                    
                    if previous_results:
                        cumulative_credit_hours = previous_results.cumulative_credit_hours + total_credit_hours
                        cumulative_grade_points = previous_results.cumulative_grade_points + total_grade_points
                    else:
                        cumulative_credit_hours = total_credit_hours
                        cumulative_grade_points = total_grade_points
                    
                    cumulative_gpa = cumulative_grade_points / cumulative_credit_hours if cumulative_credit_hours > 0 else 0
                    
                    # Create or update semester result
                    result, created = SemesterResult.objects.update_or_create(
                        student=student,
                        semester=semester,
                        program=program,
                        defaults={
                            'total_credit_hours': total_credit_hours,
                            'total_grade_points': total_grade_points,
                            'semester_gpa': round(semester_gpa, 2),
                            'cumulative_credit_hours': cumulative_credit_hours,
                            'cumulative_grade_points': cumulative_grade_points,
                            'cumulative_gpa': round(cumulative_gpa, 2)
                        }
                    )
                    
                    results_count += 1
                
                # Log the action
                AuditLog.objects.create(
                    user=user,
                    action_type=AuditLog.ActionType.CREATE,
                    content_type='SemesterResult',
                    object_id=f"{semester.id}-{program.id}",
                    object_repr=f"{semester} - {program}",
                    action_details=f"Generated {results_count} semester results for {semester} - {program}"
                )
                
                return Response({
                    "detail": f"Generated {results_count} semester results successfully.",
                    "count": results_count
                })
                
        except (Semester.DoesNotExist, Program.DoesNotExist):
            return Response(
                {"detail": "Semester or Program not found."},
                status=status.HTTP_404_NOT_FOUND
            )
    
    @action(detail=False, methods=['post'])
    def publish(self, request):
        """
        Publish semester results
        """
        user = request.user
        
        # Check if user has permission to publish results
        if not (user.is_admin or user.is_campus_admin):
            return Response(
                {"detail": "You do not have permission to publish semester results."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        semester_id = request.data.get('semester_id')
        program_id = request.data.get('program_id')
        
        if not semester_id or not program_id:
            return Response(
                {"detail": "Semester ID and Program ID are required."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            from core.models import Semester, Program
            
            semester = Semester.objects.get(id=semester_id)
            program = Program.objects.get(id=program_id)
            
            # Publish all results for this semester and program
            results = SemesterResult.objects.filter(
                semester=semester,
                program=program,
                is_published=False
            )
            
            count = results.count()
            
            if count == 0:
                return Response(
                    {"detail": "No unpublished results found for this semester and program."},
                    status=status.HTTP_404_NOT_FOUND
                )
            
            results.update(
                is_published=True,
                published_at=timezone.now()
            )
            
            # Log the action
            AuditLog.objects.create(
                user=user,
                action_type=AuditLog.ActionType.PUBLISH,
                content_type='SemesterResult',
                object_id=f"{semester.id}-{program.id}",
                object_repr=f"{semester} - {program}",
                action_details=f"Published {count} semester results for {semester} - {program}"
            )
            
            return Response({
                "detail": f"Published {count} semester results successfully.",
                "count": count
            })
            
        except (Semester.DoesNotExist, Program.DoesNotExist):
            return Response(
                {"detail": "Semester or Program not found."},
                status=status.HTTP_404_NOT_FOUND
            )

class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    """
    API endpoint for viewing audit logs
    """
    queryset = AuditLog.objects.all()
    serializer_class = AuditLogSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['user', 'action_type', 'content_type']
    search_fields = ['object_repr', 'action_details']
    ordering_fields = ['action_time', 'user__username', 'action_type']
    
    def get_queryset(self):
        user = self.request.user
        
        # Only admins and campus admins can see audit logs
        if user.is_admin:
            return AuditLog.objects.all()
        
        if user.is_campus_admin and user.campus:
            # Get users in this campus
            campus_user_ids = User.objects.filter(campus=user.campus).values_list('id', flat=True)
            return AuditLog.objects.filter(user__id__in=campus_user_ids)
        
        # Other users can only see their own audit logs
        return AuditLog.objects.filter(user=user)