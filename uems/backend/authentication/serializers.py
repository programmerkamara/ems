from rest_framework import serializers
from django.contrib.auth import authenticate
from django.utils.translation import gettext_lazy as _
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from .models import LoginAttempt, TwoFactorAuth, PasswordReset, UserSession
from users.models import User
from django.utils import timezone
from datetime import timedelta

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Custom token serializer that includes user role and other details in the token
    """
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        
        # Add custom claims
        token['role'] = user.role
        token['email'] = user.email
        token['name'] = user.get_full_name()
        token['is_two_factor_enabled'] = user.is_two_factor_enabled
        
        return token

class LoginSerializer(serializers.Serializer):
    """
    Login serializer that handles the initial authentication step
    """
    email = serializers.EmailField(required=True)
    password = serializers.CharField(required=True, write_only=True, style={'input_type': 'password'})
    
    def validate(self, data):
        email = data.get('email')
        password = data.get('password')
        
        if email and password:
            user = authenticate(request=self.context.get('request'), username=email, password=password)
            
            if not user:
                msg = _('Unable to log in with provided credentials.')
                raise serializers.ValidationError(msg, code='authorization')
        else:
            msg = _('Must include "email" and "password".')
            raise serializers.ValidationError(msg, code='authorization')
        
        data['user'] = user
        return data

class TwoFactorVerifySerializer(serializers.Serializer):
    """
    Serializer for verifying two-factor authentication tokens
    """
    email = serializers.EmailField(required=True)
    token = serializers.CharField(required=True)
    
    def validate(self, data):
        email = data.get('email')
        token = data.get('token')
        
        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            raise serializers.ValidationError(_('User not found.'), code='authorization')
        
        try:
            two_factor = TwoFactorAuth.objects.get(user=user)
            if not two_factor.is_enabled:
                raise serializers.ValidationError(_('Two-factor authentication is not enabled for this user.'), code='authorization')
            
            # Check if it's a backup code
            if two_factor.verify_backup_code(token):
                data['user'] = user
                return data
            
            # Check if it's a valid TOTP token
            if not two_factor.verify_token(token):
                raise serializers.ValidationError(_('Invalid verification code.'), code='authorization')
            
            data['user'] = user
            return data
        except TwoFactorAuth.DoesNotExist:
            raise serializers.ValidationError(_('Two-factor authentication is not set up for this user.'), code='authorization')

class TwoFactorSetupSerializer(serializers.ModelSerializer):
    """
    Serializer for setting up two-factor authentication
    """
    class Meta:
        model = TwoFactorAuth
        fields = ['is_enabled', 'method']
    
    def create(self, validated_data):
        user = self.context['request'].user
        
        # Check if 2FA already exists for this user
        try:
            two_factor = TwoFactorAuth.objects.get(user=user)
            for attr, value in validated_data.items():
                setattr(two_factor, attr, value)
            two_factor.save()
        except TwoFactorAuth.DoesNotExist:
            two_factor = TwoFactorAuth.objects.create(user=user, **validated_data)
        
        # Generate a new secret key and backup codes
        two_factor.generate_secret_key()
        two_factor.generate_backup_codes()
        
        return two_factor

class PasswordResetRequestSerializer(serializers.Serializer):
    """
    Serializer for requesting a password reset
    """
    email = serializers.EmailField(required=True)
    
    def validate_email(self, value):
        try:
            User.objects.get(email=value)
        except User.DoesNotExist:
            # We don't want to reveal if a user exists or not for security reasons
            # So we'll just pass silently
            pass
        return value

class PasswordResetConfirmSerializer(serializers.Serializer):
    """
    Serializer for confirming a password reset
    """
    token = serializers.UUIDField(required=True)
    password = serializers.CharField(required=True, write_only=True, style={'input_type': 'password'})
    password_confirm = serializers.CharField(required=True, write_only=True, style={'input_type': 'password'})
    
    def validate(self, data):
        if data['password'] != data['password_confirm']:
            raise serializers.ValidationError({"password_confirm": _("Passwords do not match.")})
        
        # Validate token
        try:
            reset = PasswordReset.objects.get(token=data['token'])
            
            if reset.is_used:
                raise serializers.ValidationError({"token": _("This reset token has already been used.")})
            
            if reset.is_expired:
                raise serializers.ValidationError({"token": _("This reset token has expired.")})
            
            data['reset'] = reset
            return data
        except PasswordReset.DoesNotExist:
            raise serializers.ValidationError({"token": _("Invalid reset token.")})

class LoginAttemptSerializer(serializers.ModelSerializer):
    """
    Serializer for login attempts
    """
    user_name = serializers.SerializerMethodField()
    
    class Meta:
        model = LoginAttempt
        fields = '__all__'
        read_only_fields = ['user', 'username', 'ip_address', 'user_agent', 'timestamp', 'was_successful', 'failure_reason']
    
    def get_user_name(self, obj):
        if obj.user:
            return obj.user.get_full_name()
        return None

class UserSessionSerializer(serializers.ModelSerializer):
    """
    Serializer for user sessions
    """
    user_name = serializers.ReadOnlyField(source='user.get_full_name')
    
    class Meta:
        model = UserSession
        fields = '__all__'
        read_only_fields = ['user', 'session_key', 'ip_address', 'user_agent', 'device_type', 'location', 'started_at', 'last_activity', 'ended_at', 'is_active']