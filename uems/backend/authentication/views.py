from rest_framework import viewsets, permissions, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.contrib.auth import authenticate
from django.utils import timezone
from datetime import timedelta
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken
from .models import LoginAttempt, TwoFactorAuth, PasswordReset, UserSession
from .serializers import (
    CustomTokenObtainPairSerializer, LoginSerializer, TwoFactorVerifySerializer,
    TwoFactorSetupSerializer, PasswordResetRequestSerializer, PasswordResetConfirmSerializer,
    LoginAttemptSerializer, UserSessionSerializer
)
from users.models import User
from examination.models import AuditLog
from django.db import transaction
from django.conf import settings
import pyotp
import qrcode
from io import BytesIO
import base64

class CustomTokenObtainPairView(TokenObtainPairView):
    """
    Custom token view that uses our serializer
    """
    serializer_class = CustomTokenObtainPairSerializer

class AuthViewSet(viewsets.ViewSet):
    """
    API endpoint for authentication operations
    """
    permission_classes = [permissions.AllowAny]
    
    @action(detail=False, methods=['post'])
    def login(self, request):
        """
        Login endpoint that handles 2FA if enabled
        """
        serializer = LoginSerializer(data=request.data, context={'request': request})
        
        if serializer.is_valid():
            user = serializer.validated_data['user']
            
            # Record login attempt
            login_attempt = LoginAttempt.objects.create(
                user=user,
                username=user.email,
                ip_address=request.META.get('REMOTE_ADDR', ''),
                user_agent=request.META.get('HTTP_USER_AGENT', ''),
                was_successful=True
            )
            
            # Check if 2FA is enabled
            if user.is_two_factor_enabled:
                # Return a response indicating 2FA is required
                return Response({
                    'detail': 'Two-factor authentication required.',
                    'email': user.email,
                    'requires_2fa': True
                })
            
            # Generate token
            refresh = RefreshToken.for_user(user)
            
            # Create user session
            UserSession.objects.create(
                user=user,
                session_key=str(refresh),
                ip_address=request.META.get('REMOTE_ADDR', ''),
                user_agent=request.META.get('HTTP_USER_AGENT', ''),
                device_type=self._get_device_type(request.META.get('HTTP_USER_AGENT', ''))
            )
            
            # Update user's last login IP
            user.last_login_ip = request.META.get('REMOTE_ADDR', '')
            user.save(update_fields=['last_login_ip'])
            
            # Log the action
            AuditLog.objects.create(
                user=user,
                action_type=AuditLog.ActionType.LOGIN,
                content_type='User',
                object_id=str(user.id),
                object_repr=str(user),
                ip_address=request.META.get('REMOTE_ADDR', ''),
                user_agent=request.META.get('HTTP_USER_AGENT', ''),
                action_details=f"User logged in: {user.email}"
            )
            
            return Response({
                'refresh': str(refresh),
                'access': str(refresh.access_token),
                'user': {
                    'id': user.id,
                    'email': user.email,
                    'name': user.get_full_name(),
                    'role': user.role,
                    'role_display': user.get_role_display(),
                    'is_two_factor_enabled': user.is_two_factor_enabled
                }
            })
        
        # Record failed login attempt
        LoginAttempt.objects.create(
            user=None,
            username=request.data.get('email', ''),
            ip_address=request.META.get('REMOTE_ADDR', ''),
            user_agent=request.META.get('HTTP_USER_AGENT', ''),
            was_successful=False,
            failure_reason='Invalid credentials'
        )
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['post'])
    def verify_2fa(self, request):
        """
        Verify 2FA token and complete login
        """
        serializer = TwoFactorVerifySerializer(data=request.data)
        
        if serializer.is_valid():
            user = serializer.validated_data['user']
            
            # Generate token
            refresh = RefreshToken.for_user(user)
            
            # Create user session
            UserSession.objects.create(
                user=user,
                session_key=str(refresh),
                ip_address=request.META.get('REMOTE_ADDR', ''),
                user_agent=request.META.get('HTTP_USER_AGENT', ''),
                device_type=self._get_device_type(request.META.get('HTTP_USER_AGENT', ''))
            )
            
            # Update user's last login IP
            user.last_login_ip = request.META.get('REMOTE_ADDR', '')
            user.save(update_fields=['last_login_ip'])
            
            # Log the action
            AuditLog.objects.create(
                user=user,
                action_type=AuditLog.ActionType.LOGIN,
                content_type='User',
                object_id=str(user.id),
                object_repr=str(user),
                ip_address=request.META.get('REMOTE_ADDR', ''),
                user_agent=request.META.get('HTTP_USER_AGENT', ''),
                action_details=f"User logged in with 2FA: {user.email}"
            )
            
            return Response({
                'refresh': str(refresh),
                'access': str(refresh.access_token),
                'user': {
                    'id': user.id,
                    'email': user.email,
                    'name': user.get_full_name(),
                    'role': user.role,
                    'role_display': user.get_role_display(),
                    'is_two_factor_enabled': user.is_two_factor_enabled
                }
            })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def logout(self, request):
        """
        Logout endpoint
        """
        try:
            # Get the token from the request
            refresh_token = request.data.get('refresh')
            
            if not refresh_token:
                return Response({"detail": "Refresh token is required."}, status=status.HTTP_400_BAD_REQUEST)
            
            # End the user session
            try:
                session = UserSession.objects.get(session_key=refresh_token, is_active=True)
                session.is_active = False
                session.ended_at = timezone.now()
                session.save()
            except UserSession.DoesNotExist:
                pass
            
            # Blacklist the token
            token = RefreshToken(refresh_token)
            token.blacklist()
            
            # Log the action
            AuditLog.objects.create(
                user=request.user,
                action_type=AuditLog.ActionType.LOGOUT,
                content_type='User',
                object_id=str(request.user.id),
                object_repr=str(request.user),
                ip_address=request.META.get('REMOTE_ADDR', ''),
                user_agent=request.META.get('HTTP_USER_AGENT', ''),
                action_details=f"User logged out: {request.user.email}"
            )
            
            return Response({"detail": "Successfully logged out."})
        except Exception as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['post'])
    def request_password_reset(self, request):
        """
        Request a password reset
        """
        serializer = PasswordResetRequestSerializer(data=request.data)
        
        if serializer.is_valid():
            email = serializer.validated_data['email']
            
            try:
                user = User.objects.get(email=email)
                
                # Create password reset token
                expiry_time = timezone.now() + timedelta(hours=24)
                reset = PasswordReset.objects.create(
                    user=user,
                    expires_at=expiry_time
                )
                
                # In a real application, send an email with the reset link
                # For now, we'll just return the token for testing
                reset_url = f"https://uems.unimak.edu.sl/reset-password/{reset.token}"
                
                # Log the action
                AuditLog.objects.create(
                    user=user,
                    action_type=AuditLog.ActionType.OTHER,
                    content_type='PasswordReset',
                    object_id=str(reset.id),
                    object_repr=f"Password reset for {user}",
                    ip_address=request.META.get('REMOTE_ADDR', ''),
                    user_agent=request.META.get('HTTP_USER_AGENT', ''),
                    action_details=f"Password reset requested for: {user.email}"
                )
                
                # In production, don't return the token/URL directly
                # Instead, return a message indicating that an email has been sent
                return Response({
                    "detail": "Password reset link has been sent to your email.",
                    "reset_url": reset_url  # Remove this in production
                })
                
            except User.DoesNotExist:
                # Don't reveal that the user doesn't exist
                return Response({
                    "detail": "If your email is registered, you will receive a password reset link."
                })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['post'])
    def confirm_password_reset(self, request):
        """
        Confirm a password reset
        """
        serializer = PasswordResetConfirmSerializer(data=request.data)
        
        if serializer.is_valid():
            reset = serializer.validated_data['reset']
            password = serializer.validated_data['password']
            
            with transaction.atomic():
                # Update the user's password
                user = reset.user
                user.set_password(password)
                user.save()
                
                # Mark the reset token as used
                reset.is_used = True
                reset.used_at = timezone.now()
                reset.ip_address = request.META.get('REMOTE_ADDR', '')
                reset.save()
                
                # Log the action
                AuditLog.objects.create(
                    user=user,
                    action_type=AuditLog.ActionType.UPDATE,
                    content_type='User',
                    object_id=str(user.id),
                    object_repr=str(user),
                    ip_address=request.META.get('REMOTE_ADDR', ''),
                    user_agent=request.META.get('HTTP_USER_AGENT', ''),
                    action_details=f"Password reset completed for: {user.email}"
                )
                
                return Response({
                    "detail": "Password has been reset successfully."
                })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    def _get_device_type(self, user_agent):
        """
        Determine device type from user agent
        """
        user_agent = user_agent.lower()
        
        if 'mobile' in user_agent or 'android' in user_agent or 'iphone' in user_agent:
            return 'Mobile'
        elif 'tablet' in user_agent or 'ipad' in user_agent:
            return 'Tablet'
        else:
            return 'Desktop'

class TwoFactorViewSet(viewsets.ViewSet):
    """
    API endpoint for managing two-factor authentication
    """
    permission_classes = [permissions.IsAuthenticated]
    
    @action(detail=False, methods=['get'])
    def status(self, request):
        """
        Get the current 2FA status
        """
        user = request.user
        
        try:
            two_factor = TwoFactorAuth.objects.get(user=user)
            return Response({
                'is_enabled': two_factor.is_enabled,
                'method': two_factor.method,
                'method_display': two_factor.get_method_display()
            })
        except TwoFactorAuth.DoesNotExist:
            return Response({
                'is_enabled': False,
                'method': None,
                'method_display': None
            })
    
    @action(detail=False, methods=['post'])
    def setup(self, request):
        """
        Set up 2FA
        """
        serializer = TwoFactorSetupSerializer(data=request.data, context={'request': request})
        
        if serializer.is_valid():
            two_factor = serializer.save()
            
            # Generate QR code for app-based 2FA
            if two_factor.method == TwoFactorAuth.TwoFactorMethod.APP:
                totp_uri = two_factor.get_totp_uri()
                
                # Generate QR code
                qr = qrcode.QRCode(
                    version=1,
                    error_correction=qrcode.constants.ERROR_CORRECT_L,
                    box_size=10,
                    border=4,
                )
                qr.add_data(totp_uri)
                qr.make(fit=True)
                
                img = qr.make_image(fill_color="black", back_color="white")
                buffer = BytesIO()
                img.save(buffer, format="PNG")
                qr_code_base64 = base64.b64encode(buffer.getvalue()).decode()
                
                # Log the action
                AuditLog.objects.create(
                    user=request.user,
                    action_type=AuditLog.ActionType.UPDATE,
                    content_type='TwoFactorAuth',
                    object_id=str(two_factor.id),
                    object_repr=f"2FA for {request.user}",
                    action_details=f"Set up 2FA for: {request.user.email}, Method: {two_factor.get_method_display()}"
                )
                
                return Response({
                    'is_enabled': two_factor.is_enabled,
                    'method': two_factor.method,
                    'method_display': two_factor.get_method_display(),
                    'secret_key': two_factor.secret_key,
                    'qr_code': qr_code_base64,
                    'backup_codes': two_factor.backup_codes
                })
            
            return Response({
                'is_enabled': two_factor.is_enabled,
                'method': two_factor.method,
                'method_display': two_factor.get_method_display()
            })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['post'])
    def verify_setup(self, request):
        """
        Verify 2FA setup with a token
        """
        token = request.data.get('token')
        
        if not token:
            return Response({"detail": "Token is required."}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            two_factor = TwoFactorAuth.objects.get(user=request.user)
            
            if two_factor.verify_token(token):
                # Enable 2FA
                two_factor.is_enabled = True
                two_factor.save()
                
                # Update user
                user = request.user
                user.is_two_factor_enabled = True
                user.save()
                
                # Log the action
                AuditLog.objects.create(
                    user=request.user,
                    action_type=AuditLog.ActionType.UPDATE,
                    content_type='TwoFactorAuth',
                    object_id=str(two_factor.id),
                    object_repr=f"2FA for {request.user}",
                    action_details=f"Verified and enabled 2FA for: {request.user.email}"
                )
                
                return Response({
                    'detail': 'Two-factor authentication has been enabled.',
                    'is_enabled': True
                })
            
            return Response({"detail": "Invalid token."}, status=status.HTTP_400_BAD_REQUEST)
            
        except TwoFactorAuth.DoesNotExist:
            return Response({"detail": "Two-factor authentication not set up."}, status=status.HTTP_404_NOT_FOUND)
    
    @action(detail=False, methods=['post'])
    def disable(self, request):
        """
        Disable 2FA
        """
        password = request.data.get('password')
        
        if not password:
            return Response({"detail": "Password is required."}, status=status.HTTP_400_BAD_REQUEST)
        
        # Verify password
        if not request.user.check_password(password):
            return Response({"detail": "Incorrect password."}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            two_factor = TwoFactorAuth.objects.get(user=request.user)
            two_factor.is_enabled = False
            two_factor.save()
            
            # Update user
            user = request.user
            user.is_two_factor_enabled = False
            user.save()
            
            # Log the action
            AuditLog.objects.create(
                user=request.user,
                action_type=AuditLog.ActionType.UPDATE,
                content_type='TwoFactorAuth',
                object_id=str(two_factor.id),
                object_repr=f"2FA for {request.user}",
                action_details=f"Disabled 2FA for: {request.user.email}"
            )
            
            return Response({
                'detail': 'Two-factor authentication has been disabled.',
                'is_enabled': False
            })
            
        except TwoFactorAuth.DoesNotExist:
            return Response({"detail": "Two-factor authentication not set up."}, status=status.HTTP_404_NOT_FOUND)
    
    @action(detail=False, methods=['post'])
    def generate_backup_codes(self, request):
        """
        Generate new backup codes
        """
        try:
            two_factor = TwoFactorAuth.objects.get(user=request.user)
            backup_codes = two_factor.generate_backup_codes()
            
            # Log the action
            AuditLog.objects.create(
                user=request.user,
                action_type=AuditLog.ActionType.UPDATE,
                content_type='TwoFactorAuth',
                object_id=str(two_factor.id),
                object_repr=f"2FA for {request.user}",
                action_details=f"Generated new backup codes for: {request.user.email}"
            )
            
            return Response({
                'backup_codes': backup_codes
            })
            
        except TwoFactorAuth.DoesNotExist:
            return Response({"detail": "Two-factor authentication not set up."}, status=status.HTTP_404_NOT_FOUND)

class LoginAttemptViewSet(viewsets.ReadOnlyModelViewSet):
    """
    API endpoint for viewing login attempts
    """
    queryset = LoginAttempt.objects.all()
    serializer_class = LoginAttemptSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['user', 'username', 'was_successful']
    search_fields = ['username', 'ip_address', 'user_agent', 'failure_reason']
    ordering_fields = ['timestamp', 'username']
    
    def get_queryset(self):
        user = self.request.user
        
        # Only admins and campus admins can see login attempts
        if user.is_admin:
            return LoginAttempt.objects.all()
        
        if user.is_campus_admin and user.campus:
            # Get users in this campus
            campus_user_ids = User.objects.filter(campus=user.campus).values_list('id', flat=True)
            return LoginAttempt.objects.filter(user__id__in=campus_user_ids)
        
        # Other users can only see their own login attempts
        return LoginAttempt.objects.filter(user=user)

class UserSessionViewSet(viewsets.ReadOnlyModelViewSet):
    """
    API endpoint for viewing user sessions
    """
    queryset = UserSession.objects.all()
    serializer_class = UserSessionSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['user', 'is_active', 'device_type']
    search_fields = ['ip_address', 'user_agent', 'location']
    ordering_fields = ['started_at', 'last_activity']
    
    def get_queryset(self):
        user = self.request.user
        
        # Only admins and campus admins can see all sessions
        if user.is_admin:
            return UserSession.objects.all()
        
        if user.is_campus_admin and user.campus:
            # Get users in this campus
            campus_user_ids = User.objects.filter(campus=user.campus).values_list('id', flat=True)
            return UserSession.objects.filter(user__id__in=campus_user_ids)
        
        # Other users can only see their own sessions
        return UserSession.objects.filter(user=user)
    
    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def terminate(self, request, pk=None):
        """
        Terminate a session
        """
        session = self.get_object()
        
        # Check if user has permission to terminate this session
        if not (request.user.is_admin or request.user.is_campus_admin or session.user == request.user):
            return Response({"detail": "You do not have permission to terminate this session."}, status=status.HTTP_403_FORBIDDEN)
        
        session.is_active = False
        session.ended_at = timezone.now()
        session.save()
        
        # Log the action
        AuditLog.objects.create(
            user=request.user,
            action_type=AuditLog.ActionType.OTHER,
            content_type='UserSession',
            object_id=str(session.id),
            object_repr=f"Session for {session.user}",
            action_details=f"Terminated session for: {session.user.email}"
        )
        
        return Response({"detail": "Session terminated successfully."})