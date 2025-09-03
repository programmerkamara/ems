from django.db import models
from django.utils.translation import gettext_lazy as _
import uuid
import pyotp
from django.conf import settings

class LoginAttempt(models.Model):
    """
    Records login attempts for security monitoring.
    """
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, null=True, blank=True, related_name='login_attempts')
    username = models.CharField(max_length=255)  # Store the attempted username regardless of success
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True, null=True)
    timestamp = models.DateTimeField(auto_now_add=True)
    was_successful = models.BooleanField(default=False)
    failure_reason = models.CharField(max_length=100, blank=True, null=True)
    
    class Meta:
        verbose_name = _('login attempt')
        verbose_name_plural = _('login attempts')
        ordering = ['-timestamp']
    
    def __str__(self):
        status = "Success" if self.was_successful else "Failed"
        return f"{self.username} - {self.timestamp} - {status}"

class TwoFactorAuth(models.Model):
    """
    Manages two-factor authentication for users.
    """
    class TwoFactorMethod(models.TextChoices):
        APP = 'APP', _('Authenticator App')
        SMS = 'SMS', _('SMS')
        EMAIL = 'EMAIL', _('Email')
    
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='two_factor_auth')
    is_enabled = models.BooleanField(default=False)
    method = models.CharField(max_length=5, choices=TwoFactorMethod.choices, default=TwoFactorMethod.APP)
    secret_key = models.CharField(max_length=255, blank=True, null=True)
    backup_codes = models.JSONField(default=list)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = _('two-factor authentication')
        verbose_name_plural = _('two-factor authentications')
    
    def __str__(self):
        status = "Enabled" if self.is_enabled else "Disabled"
        return f"{self.user} - 2FA {status} ({self.get_method_display()})"
    
    def generate_secret_key(self):
        """Generate a new secret key for TOTP."""
        self.secret_key = pyotp.random_base32()
        self.save()
        return self.secret_key
    
    def get_totp_uri(self):
        """Get the TOTP URI for QR code generation."""
        if not self.secret_key:
            self.generate_secret_key()
        
        totp = pyotp.TOTP(self.secret_key)
        return totp.provisioning_uri(name=self.user.email, issuer_name="UniMak UEMS")
    
    def verify_token(self, token):
        """Verify a TOTP token."""
        if not self.secret_key:
            return False
        
        totp = pyotp.TOTP(self.secret_key)
        return totp.verify(token)
    
    def generate_backup_codes(self, count=10):
        """Generate backup codes for account recovery."""
        codes = []
        for _ in range(count):
            codes.append(str(uuid.uuid4())[:8])
        
        self.backup_codes = codes
        self.save()
        return codes
    
    def verify_backup_code(self, code):
        """Verify and consume a backup code."""
        if code in self.backup_codes:
            # Remove the used code
            self.backup_codes.remove(code)
            self.save()
            return True
        return False

class PasswordReset(models.Model):
    """
    Manages password reset requests.
    """
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='password_resets')
    token = models.UUIDField(default=uuid.uuid4, editable=False, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    is_used = models.BooleanField(default=False)
    used_at = models.DateTimeField(null=True, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    
    class Meta:
        verbose_name = _('password reset')
        verbose_name_plural = _('password resets')
        ordering = ['-created_at']
    
    def __str__(self):
        status = "Used" if self.is_used else "Active"
        return f"{self.user} - {self.created_at} - {status}"
    
    @property
    def is_expired(self):
        """Check if the token has expired."""
        from django.utils import timezone
        return timezone.now() > self.expires_at

class UserSession(models.Model):
    """
    Tracks active user sessions for security monitoring.
    """
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='sessions')
    session_key = models.CharField(max_length=40, unique=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True, null=True)
    device_type = models.CharField(max_length=20, blank=True, null=True)  # Mobile, Desktop, Tablet, etc.
    location = models.CharField(max_length=255, blank=True, null=True)  # Approximate location based on IP
    
    started_at = models.DateTimeField(auto_now_add=True)
    last_activity = models.DateTimeField(auto_now=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    
    is_active = models.BooleanField(default=True)
    
    class Meta:
        verbose_name = _('user session')
        verbose_name_plural = _('user sessions')
        ordering = ['-last_activity']
    
    def __str__(self):
        status = "Active" if self.is_active else "Ended"
        return f"{self.user} - {self.started_at} - {status}"