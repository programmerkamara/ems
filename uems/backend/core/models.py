from django.db import models
from django.utils.translation import gettext_lazy as _

class TimeStampedModel(models.Model):
    """
    An abstract base class model that provides self-updating
    created_at and updated_at fields.
    """
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True

class Campus(TimeStampedModel):
    """
    Represents a university campus.
    """
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=10, unique=True)
    address = models.TextField()
    phone = models.CharField(max_length=20, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = _('campus')
        verbose_name_plural = _('campuses')
        ordering = ['name']

    def __str__(self):
        return self.name

class Faculty(TimeStampedModel):
    """
    Represents a faculty within the university.
    """
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=10, unique=True)
    description = models.TextField(blank=True, null=True)
    campus = models.ForeignKey(Campus, on_delete=models.CASCADE, related_name='faculties')
    dean = models.ForeignKey('users.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='dean_of_faculty')
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = _('faculty')
        verbose_name_plural = _('faculties')
        ordering = ['name']

    def __str__(self):
        return f"{self.name} - {self.campus.name}"

class Department(TimeStampedModel):
    """
    Represents an academic department within a faculty.
    """
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=10, unique=True)
    description = models.TextField(blank=True, null=True)
    faculty = models.ForeignKey(Faculty, on_delete=models.CASCADE, related_name='departments')
    head = models.ForeignKey('users.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='head_of_department')
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = _('department')
        verbose_name_plural = _('departments')
        ordering = ['name']

    def __str__(self):
        return f"{self.name} - {self.faculty.name}"

class Program(TimeStampedModel):
    """
    Represents an academic program offered by a department.
    """
    class ProgramLevel(models.TextChoices):
        CERTIFICATE = 'CERT', _('Certificate')
        DIPLOMA = 'DIP', _('Diploma')
        BACHELORS = 'BSC', _('Bachelor\'s Degree')
        MASTERS = 'MSC', _('Master\'s Degree')
        DOCTORATE = 'PHD', _('Doctorate')
    
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=10, unique=True)
    level = models.CharField(max_length=5, choices=ProgramLevel.choices)
    description = models.TextField(blank=True, null=True)
    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name='programs')
    duration_years = models.PositiveSmallIntegerField(default=4)
    coordinator = models.ForeignKey('users.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='coordinated_programs')
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = _('program')
        verbose_name_plural = _('programs')
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.get_level_display()}) - {self.department.name}"

class AcademicYear(TimeStampedModel):
    """
    Represents an academic year.
    """
    name = models.CharField(max_length=20)  # e.g., "2024/2025"
    start_date = models.DateField()
    end_date = models.DateField()
    is_current = models.BooleanField(default=False)

    class Meta:
        verbose_name = _('academic year')
        verbose_name_plural = _('academic years')
        ordering = ['-start_date']

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        # Ensure only one academic year is marked as current
        if self.is_current:
            AcademicYear.objects.filter(is_current=True).update(is_current=False)
        super().save(*args, **kwargs)

class Semester(TimeStampedModel):
    """
    Represents a semester within an academic year.
    """
    class SemesterType(models.TextChoices):
        FIRST = '1', _('First Semester')
        SECOND = '2', _('Second Semester')
        THIRD = '3', _('Third Semester')
    
    academic_year = models.ForeignKey(AcademicYear, on_delete=models.CASCADE, related_name='semesters')
    semester_type = models.CharField(max_length=1, choices=SemesterType.choices)
    start_date = models.DateField()
    end_date = models.DateField()
    is_current = models.BooleanField(default=False)

    class Meta:
        verbose_name = _('semester')
        verbose_name_plural = _('semesters')
        ordering = ['academic_year', 'semester_type']
        unique_together = ['academic_year', 'semester_type']

    def __str__(self):
        return f"{self.get_semester_type_display()} - {self.academic_year.name}"

    def save(self, *args, **kwargs):
        # Ensure only one semester is marked as current
        if self.is_current:
            Semester.objects.filter(is_current=True).update(is_current=False)
        super().save(*args, **kwargs)

class Course(TimeStampedModel):
    """
    Represents a course offered in a program.
    """
    code = models.CharField(max_length=10)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, null=True)
    credit_hours = models.PositiveSmallIntegerField(default=3)
    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name='courses')
    programs = models.ManyToManyField(Program, related_name='courses')
    prerequisites = models.ManyToManyField('self', symmetrical=False, blank=True, related_name='is_prerequisite_for')
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = _('course')
        verbose_name_plural = _('courses')
        ordering = ['code']
        unique_together = ['code', 'department']

    def __str__(self):
        return f"{self.code} - {self.title}"

class CourseOffering(TimeStampedModel):
    """
    Represents a specific offering of a course in a semester.
    """
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='offerings')
    semester = models.ForeignKey(Semester, on_delete=models.CASCADE, related_name='course_offerings')
    lecturer = models.ForeignKey('users.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='taught_courses')
    data_entry_officer = models.ForeignKey('users.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='managed_courses')
    campus = models.ForeignKey(Campus, on_delete=models.CASCADE, related_name='course_offerings')
    
    # Grade submission windows
    ca_submission_start = models.DateTimeField(null=True, blank=True)
    ca_submission_end = models.DateTimeField(null=True, blank=True)
    exam_submission_start = models.DateTimeField(null=True, blank=True)
    exam_submission_end = models.DateTimeField(null=True, blank=True)
    
    # Status flags
    is_active = models.BooleanField(default=True)
    ca_grades_submitted = models.BooleanField(default=False)
    exam_grades_submitted = models.BooleanField(default=False)
    grades_validated = models.BooleanField(default=False)
    grades_approved = models.BooleanField(default=False)
    grades_published = models.BooleanField(default=False)

    class Meta:
        verbose_name = _('course offering')
        verbose_name_plural = _('course offerings')
        ordering = ['semester', 'course__code']
        unique_together = ['course', 'semester', 'campus']

    def __str__(self):
        return f"{self.course.code} - {self.semester} ({self.campus.name})"

class Enrollment(TimeStampedModel):
    """
    Represents a student's enrollment in a course offering.
    """
    student = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='enrollments')
    course_offering = models.ForeignKey(CourseOffering, on_delete=models.CASCADE, related_name='enrollments')
    
    # Attendance tracking
    attendance_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=0.00)
    is_eligible_for_exam = models.BooleanField(default=True)
    
    # Special status flags
    is_repeating = models.BooleanField(default=False)
    is_withdrawn = models.BooleanField(default=False)
    
    class Meta:
        verbose_name = _('enrollment')
        verbose_name_plural = _('enrollments')
        unique_together = ['student', 'course_offering']

    def __str__(self):
        return f"{self.student} - {self.course_offering}"

class AttendanceRecord(TimeStampedModel):
    """
    Records a student's attendance for a specific class session.
    """
    enrollment = models.ForeignKey(Enrollment, on_delete=models.CASCADE, related_name='attendance_records')
    date = models.DateField()
    is_present = models.BooleanField(default=False)
    remarks = models.CharField(max_length=255, blank=True, null=True)
    recorded_by = models.ForeignKey('users.User', on_delete=models.SET_NULL, null=True, related_name='recorded_attendance')

    class Meta:
        verbose_name = _('attendance record')
        verbose_name_plural = _('attendance records')
        unique_together = ['enrollment', 'date']

    def __str__(self):
        status = "Present" if self.is_present else "Absent"
        return f"{self.enrollment.student} - {self.date} - {status}"

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        # Update attendance percentage in enrollment
        enrollment = self.enrollment
        total_records = enrollment.attendance_records.count()
        present_count = enrollment.attendance_records.filter(is_present=True).count()
        if total_records > 0:
            percentage = (present_count / total_records) * 100
            enrollment.attendance_percentage = percentage
            # Check if student meets eligibility criteria (e.g., 75% attendance required)
            enrollment.is_eligible_for_exam = percentage >= 75
            enrollment.save()