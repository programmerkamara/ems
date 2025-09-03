from django.db import models
from django.utils.translation import gettext_lazy as _
from django.core.validators import MinValueValidator, MaxValueValidator
import uuid
import qrcode
from io import BytesIO
from django.core.files import File
from PIL import Image

class Grade(models.Model):
    """
    Represents a student's grade for a course offering.
    """
    class SpecialGradeStatus(models.TextChoices):
        NONE = 'NONE', _('None')
        INCOMPLETE = 'I', _('Incomplete')
        DEFERRED = 'DEF', _('Deferred')
        REFERENCE = 'REF', _('Reference')
        WITHDRAWN = 'W', _('Withdrawn')
    
    enrollment = models.OneToOneField('core.Enrollment', on_delete=models.CASCADE, related_name='grade')
    
    # Continuous Assessment (20%)
    ca_score = models.DecimalField(
        max_digits=5, 
        decimal_places=2, 
        validators=[MinValueValidator(0), MaxValueValidator(20)],
        null=True,
        blank=True
    )
    ca_submitted_by = models.ForeignKey(
        'users.User', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='submitted_ca_grades'
    )
    ca_submitted_at = models.DateTimeField(null=True, blank=True)
    ca_last_modified_by = models.ForeignKey(
        'users.User', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='modified_ca_grades'
    )
    ca_last_modified_at = models.DateTimeField(null=True, blank=True)
    
    # Exam Score (80%)
    exam_score = models.DecimalField(
        max_digits=5, 
        decimal_places=2, 
        validators=[MinValueValidator(0), MaxValueValidator(80)],
        null=True,
        blank=True
    )
    exam_submitted_by = models.ForeignKey(
        'users.User', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='submitted_exam_grades'
    )
    exam_submitted_at = models.DateTimeField(null=True, blank=True)
    exam_last_modified_by = models.ForeignKey(
        'users.User', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='modified_exam_grades'
    )
    exam_last_modified_at = models.DateTimeField(null=True, blank=True)
    
    # Final Grade
    total_score = models.DecimalField(
        max_digits=5, 
        decimal_places=2, 
        validators=[MinValueValidator(0), MaxValueValidator(100)],
        null=True,
        blank=True
    )
    letter_grade = models.CharField(max_length=2, null=True, blank=True)
    grade_point = models.DecimalField(max_digits=3, decimal_places=2, null=True, blank=True)
    
    # Special status
    special_status = models.CharField(
        max_length=4,
        choices=SpecialGradeStatus.choices,
        default=SpecialGradeStatus.NONE
    )
    
    # Verification and approval
    is_validated = models.BooleanField(default=False)
    validated_by = models.ForeignKey(
        'users.User', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='validated_grades'
    )
    validated_at = models.DateTimeField(null=True, blank=True)
    
    is_approved = models.BooleanField(default=False)
    approved_by = models.ForeignKey(
        'users.User', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='approved_grades'
    )
    approved_at = models.DateTimeField(null=True, blank=True)
    
    is_published = models.BooleanField(default=False)
    published_at = models.DateTimeField(null=True, blank=True)
    
    # Verification code for result checking
    verification_code = models.UUIDField(default=uuid.uuid4, editable=False, unique=True)
    qr_code = models.ImageField(upload_to='grade_qr_codes/', blank=True, null=True)
    
    # Audit trail
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = _('grade')
        verbose_name_plural = _('grades')
    
    def __str__(self):
        if self.special_status != self.SpecialGradeStatus.NONE:
            return f"{self.enrollment.student} - {self.enrollment.course_offering.course.code} - {self.get_special_status_display()}"
        elif self.letter_grade:
            return f"{self.enrollment.student} - {self.enrollment.course_offering.course.code} - {self.letter_grade}"
        else:
            return f"{self.enrollment.student} - {self.enrollment.course_offering.course.code} - Pending"
    
    def save(self, *args, **kwargs):
        # Calculate total score if both CA and exam scores are available
        if self.ca_score is not None and self.exam_score is not None and self.special_status == self.SpecialGradeStatus.NONE:
            self.total_score = self.ca_score + self.exam_score
            
            # Calculate letter grade and grade point based on total score
            if self.total_score >= 80:
                self.letter_grade = 'A+'
                self.grade_point = 4.0
            elif self.total_score >= 75:
                self.letter_grade = 'A'
                self.grade_point = 4.0
            elif self.total_score >= 70:
                self.letter_grade = 'A-'
                self.grade_point = 3.7
            elif self.total_score >= 65:
                self.letter_grade = 'B+'
                self.grade_point = 3.3
            elif self.total_score >= 60:
                self.letter_grade = 'B'
                self.grade_point = 3.0
            elif self.total_score >= 55:
                self.letter_grade = 'B-'
                self.grade_point = 2.7
            elif self.total_score >= 50:
                self.letter_grade = 'C+'
                self.grade_point = 2.3
            elif self.total_score >= 45:
                self.letter_grade = 'C'
                self.grade_point = 2.0
            elif self.total_score >= 40:
                self.letter_grade = 'C-'
                self.grade_point = 1.7
            elif self.total_score >= 35:
                self.letter_grade = 'D+'
                self.grade_point = 1.3
            elif self.total_score >= 30:
                self.letter_grade = 'D'
                self.grade_point = 1.0
            else:
                self.letter_grade = 'F'
                self.grade_point = 0.0
        
        # Handle special status grades
        elif self.special_status != self.SpecialGradeStatus.NONE:
            if self.special_status == self.SpecialGradeStatus.INCOMPLETE:
                self.letter_grade = 'I'
                self.grade_point = None
            elif self.special_status == self.SpecialGradeStatus.DEFERRED:
                self.letter_grade = 'DEF'
                self.grade_point = None
            elif self.special_status == self.SpecialGradeStatus.REFERENCE:
                self.letter_grade = 'REF'
                self.grade_point = None
            elif self.special_status == self.SpecialGradeStatus.WITHDRAWN:
                self.letter_grade = 'W'
                self.grade_point = None
        
        # Generate QR code if it doesn't exist and the grade is published
        if self.is_published and not self.qr_code:
            qr = qrcode.QRCode(
                version=1,
                error_correction=qrcode.constants.ERROR_CORRECT_L,
                box_size=10,
                border=4,
            )
            qr.add_data(f"https://uems.unimak.edu.sl/verify/{self.verification_code}")
            qr.make(fit=True)
            
            img = qr.make_image(fill_color="black", back_color="white")
            buffer = BytesIO()
            img.save(buffer, format="PNG")
            
            self.qr_code.save(
                f"grade_qr_{self.verification_code}.png",
                File(buffer),
                save=False
            )
        
        super().save(*args, **kwargs)

class GradeChangeRequest(models.Model):
    """
    Represents a request to change a grade after it has been submitted.
    """
    class RequestStatus(models.TextChoices):
        PENDING = 'PENDING', _('Pending')
        APPROVED = 'APPROVED', _('Approved')
        REJECTED = 'REJECTED', _('Rejected')
    
    grade = models.ForeignKey(Grade, on_delete=models.CASCADE, related_name='change_requests')
    requested_by = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='grade_change_requests')
    requested_at = models.DateTimeField(auto_now_add=True)
    
    # What is being changed
    change_ca_score = models.BooleanField(default=False)
    new_ca_score = models.DecimalField(
        max_digits=5, 
        decimal_places=2, 
        validators=[MinValueValidator(0), MaxValueValidator(20)],
        null=True,
        blank=True
    )
    
    change_exam_score = models.BooleanField(default=False)
    new_exam_score = models.DecimalField(
        max_digits=5, 
        decimal_places=2, 
        validators=[MinValueValidator(0), MaxValueValidator(80)],
        null=True,
        blank=True
    )
    
    change_special_status = models.BooleanField(default=False)
    new_special_status = models.CharField(
        max_length=4,
        choices=Grade.SpecialGradeStatus.choices,
        null=True,
        blank=True
    )
    
    # Justification and approval
    reason = models.TextField()
    supporting_document = models.FileField(upload_to='grade_change_documents/', null=True, blank=True)
    
    status = models.CharField(
        max_length=10,
        choices=RequestStatus.choices,
        default=RequestStatus.PENDING
    )
    
    reviewed_by = models.ForeignKey(
        'users.User', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='reviewed_grade_changes'
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    review_comments = models.TextField(blank=True, null=True)
    
    # Audit trail
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = _('grade change request')
        verbose_name_plural = _('grade change requests')
    
    def __str__(self):
        return f"Change request for {self.grade} by {self.requested_by}"

class ExamTimetable(models.Model):
    """
    Represents an examination timetable for a semester.
    """
    semester = models.ForeignKey('core.Semester', on_delete=models.CASCADE, related_name='exam_timetables')
    campus = models.ForeignKey('core.Campus', on_delete=models.CASCADE, related_name='exam_timetables')
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    
    start_date = models.DateField()
    end_date = models.DateField()
    
    created_by = models.ForeignKey('users.User', on_delete=models.SET_NULL, null=True, related_name='created_timetables')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    is_published = models.BooleanField(default=False)
    published_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        verbose_name = _('exam timetable')
        verbose_name_plural = _('exam timetables')
        unique_together = ['semester', 'campus']
    
    def __str__(self):
        return f"{self.title} - {self.semester} ({self.campus.name})"

class ExamSession(models.Model):
    """
    Represents a specific exam session within a timetable.
    """
    timetable = models.ForeignKey(ExamTimetable, on_delete=models.CASCADE, related_name='sessions')
    course_offering = models.ForeignKey('core.CourseOffering', on_delete=models.CASCADE, related_name='exam_sessions')
    
    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    
    venue = models.CharField(max_length=100)
    invigilators = models.ManyToManyField('users.User', related_name='invigilated_exams')
    
    special_instructions = models.TextField(blank=True, null=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = _('exam session')
        verbose_name_plural = _('exam sessions')
        unique_together = ['timetable', 'course_offering']
        ordering = ['date', 'start_time']
    
    def __str__(self):
        return f"{self.course_offering.course.code} - {self.date} {self.start_time}"

class ResultVerification(models.Model):
    """
    Records verification attempts for grade results.
    """
    grade = models.ForeignKey(Grade, on_delete=models.CASCADE, related_name='verifications')
    verification_code = models.UUIDField()
    verified_at = models.DateTimeField(auto_now_add=True)
    ip_address = models.GenericIPAddressField()
    user_agent = models.TextField(blank=True, null=True)
    verified_by = models.ForeignKey('users.User', on_delete=models.SET_NULL, null=True, blank=True)
    is_valid = models.BooleanField()
    
    class Meta:
        verbose_name = _('result verification')
        verbose_name_plural = _('result verifications')
    
    def __str__(self):
        status = "Valid" if self.is_valid else "Invalid"
        return f"{self.verification_code} - {self.verified_at} - {status}"

class SemesterResult(models.Model):
    """
    Aggregated results for a student in a specific semester.
    """
    student = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='semester_results')
    semester = models.ForeignKey('core.Semester', on_delete=models.CASCADE, related_name='student_results')
    program = models.ForeignKey('core.Program', on_delete=models.CASCADE, related_name='student_semester_results')
    
    total_credit_hours = models.PositiveSmallIntegerField(default=0)
    total_grade_points = models.DecimalField(max_digits=8, decimal_places=2, default=0.00)
    semester_gpa = models.DecimalField(max_digits=4, decimal_places=2, default=0.00)
    
    # Cumulative data
    cumulative_credit_hours = models.PositiveSmallIntegerField(default=0)
    cumulative_grade_points = models.DecimalField(max_digits=8, decimal_places=2, default=0.00)
    cumulative_gpa = models.DecimalField(max_digits=4, decimal_places=2, default=0.00)
    
    # Verification
    verification_code = models.UUIDField(default=uuid.uuid4, editable=False, unique=True)
    qr_code = models.ImageField(upload_to='result_qr_codes/', blank=True, null=True)
    
    # Status
    is_published = models.BooleanField(default=False)
    published_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = _('semester result')
        verbose_name_plural = _('semester results')
        unique_together = ['student', 'semester', 'program']
    
    def __str__(self):
        return f"{self.student} - {self.semester} - GPA: {self.semester_gpa}"
    
    def save(self, *args, **kwargs):
        # Generate QR code if it doesn't exist and the result is published
        if self.is_published and not self.qr_code:
            qr = qrcode.QRCode(
                version=1,
                error_correction=qrcode.constants.ERROR_CORRECT_L,
                box_size=10,
                border=4,
            )
            qr.add_data(f"https://uems.unimak.edu.sl/verify-result/{self.verification_code}")
            qr.make(fit=True)
            
            img = qr.make_image(fill_color="black", back_color="white")
            buffer = BytesIO()
            img.save(buffer, format="PNG")
            
            self.qr_code.save(
                f"result_qr_{self.verification_code}.png",
                File(buffer),
                save=False
            )
        
        super().save(*args, **kwargs)

class AuditLog(models.Model):
    """
    Records all significant actions in the examination system for accountability.
    """
    class ActionType(models.TextChoices):
        CREATE = 'CREATE', _('Create')
        UPDATE = 'UPDATE', _('Update')
        DELETE = 'DELETE', _('Delete')
        VIEW = 'VIEW', _('View')
        SUBMIT = 'SUBMIT', _('Submit')
        VALIDATE = 'VALIDATE', _('Validate')
        APPROVE = 'APPROVE', _('Approve')
        PUBLISH = 'PUBLISH', _('Publish')
        VERIFY = 'VERIFY', _('Verify')
        LOGIN = 'LOGIN', _('Login')
        LOGOUT = 'LOGOUT', _('Logout')
        OTHER = 'OTHER', _('Other')
    
    user = models.ForeignKey('users.User', on_delete=models.SET_NULL, null=True, related_name='audit_logs')
    action_type = models.CharField(max_length=10, choices=ActionType.choices)
    action_time = models.DateTimeField(auto_now_add=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True, null=True)
    
    # What was affected
    content_type = models.CharField(max_length=100)  # e.g., "Grade", "CourseOffering", etc.
    object_id = models.CharField(max_length=50)  # Primary key of the affected object
    object_repr = models.CharField(max_length=255)  # String representation of the object
    
    # Details of the action
    action_details = models.TextField(blank=True, null=True)
    
    class Meta:
        verbose_name = _('audit log')
        verbose_name_plural = _('audit logs')
        ordering = ['-action_time']
    
    def __str__(self):
        return f"{self.user} - {self.get_action_type_display()} - {self.content_type} - {self.action_time}"