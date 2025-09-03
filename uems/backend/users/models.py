from django.db import models
from django.contrib.auth.models import AbstractUser
from django.utils.translation import gettext_lazy as _

class User(AbstractUser):
    """
    Custom User model for UniMak Examination Management System.
    Extends Django's AbstractUser to add role-based access control.
    """
    class Role(models.TextChoices):
        ADMIN = 'ADMIN', _('University Admin')
        CAMPUS_ADMIN = 'CAMPUS_ADMIN', _('Campus Admin')
        LECTURER = 'LECTURER', _('Lecturer')
        DATA_ENTRY = 'DATA_ENTRY', _('Data Entry Officer')
        QUALITY_ASSURANCE = 'QA', _('Quality Assurance Officer')
        DEAN = 'DEAN', _('Dean / Head of Department')
        STUDENT = 'STUDENT', _('Student')
        EXTERNAL_VERIFIER = 'EXTERNAL', _('External Verifier')
    
    email = models.EmailField(_('email address'), unique=True)
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.STUDENT,
    )
    staff_id = models.CharField(max_length=20, blank=True, null=True)
    student_id = models.CharField(max_length=20, blank=True, null=True)
    phone_number = models.CharField(max_length=15, blank=True, null=True)
    profile_picture = models.ImageField(upload_to='profile_pictures/', blank=True, null=True)
    
    # Campus relationship (will be defined after Campus model is created)
    campus = models.ForeignKey(
        'core.Campus',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='users'
    )
    
    # Department relationship (will be defined after Department model is created)
    department = models.ForeignKey(
        'core.Department',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='users'
    )
    
    # Faculty relationship (will be defined after Faculty model is created)
    faculty = models.ForeignKey(
        'core.Faculty',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='users'
    )
    
    # Two-factor authentication fields
    is_two_factor_enabled = models.BooleanField(default=False)
    last_login_ip = models.GenericIPAddressField(null=True, blank=True)
    
    # Audit fields
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username', 'first_name', 'last_name']
    
    class Meta:
        verbose_name = _('user')
        verbose_name_plural = _('users')
        
    def __str__(self):
        return f"{self.get_full_name()} ({self.get_role_display()})"
    
    @property
    def is_admin(self):
        return self.role == self.Role.ADMIN
    
    @property
    def is_campus_admin(self):
        return self.role == self.Role.CAMPUS_ADMIN
    
    @property
    def is_lecturer(self):
        return self.role == self.Role.LECTURER
    
    @property
    def is_data_entry(self):
        return self.role == self.Role.DATA_ENTRY
    
    @property
    def is_quality_assurance(self):
        return self.role == self.Role.QA
    
    @property
    def is_dean(self):
        return self.role == self.Role.DEAN
    
    @property
    def is_student(self):
        return self.role == self.Role.STUDENT
    
    @property
    def is_external_verifier(self):
        return self.role == self.Role.EXTERNAL_VERIFIER