from rest_framework import viewsets, permissions, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from .models import User
from .serializers import (
    UserSerializer, UserCreateSerializer, UserUpdateSerializer,
    PasswordChangeSerializer
)
from examination.models import AuditLog

class IsAdminOrReadOnly(permissions.BasePermission):
    """
    Custom permission to only allow admins to create/update/delete users.
    """
    def has_permission(self, request, view):
        # Read permissions are allowed to any request
        if request.method in permissions.SAFE_METHODS:
            return True
        
        # Write permissions are only allowed to admin users
        return request.user.is_admin

class UserViewSet(viewsets.ModelViewSet):
    """
    API endpoint for managing users
    """
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['role', 'campus', 'department', 'faculty', 'is_active']
    search_fields = ['username', 'email', 'first_name', 'last_name', 'staff_id', 'student_id']
    ordering_fields = ['username', 'email', 'first_name', 'last_name', 'date_joined']
    
    def get_serializer_class(self):
        if self.action == 'create':
            return UserCreateSerializer
        elif self.action in ['update', 'partial_update']:
            return UserUpdateSerializer
        elif self.action == 'change_password':
            return PasswordChangeSerializer
        return UserSerializer
    
    def get_queryset(self):
        user = self.request.user
        
        # Admin users can see all users
        if user.is_admin:
            return User.objects.all()
        
        # Campus admins can see users in their campus
        if user.is_campus_admin and user.campus:
            return User.objects.filter(campus=user.campus)
        
        # Deans can see users in their faculty
        if user.is_dean and user.faculty:
            return User.objects.filter(faculty=user.faculty)
        
        # Department heads can see users in their department
        if user.role == User.Role.DEAN and user.department:
            return User.objects.filter(department=user.department)
        
        # Lecturers can see students in their courses
        if user.is_lecturer:
            # Get all students enrolled in courses taught by this lecturer
            student_ids = set()
            for course_offering in user.taught_courses.all():
                student_ids.update(course_offering.enrollments.values_list('student_id', flat=True))
            
            return User.objects.filter(id__in=student_ids)
        
        # Other users can only see themselves
        return User.objects.filter(id=user.id)
    
    def perform_create(self, serializer):
        user = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.CREATE,
            content_type='User',
            object_id=str(user.id),
            object_repr=str(user),
            action_details=f"Created user: {user.get_full_name()} ({user.email})"
        )
    
    def perform_update(self, serializer):
        user = serializer.save()
        
        # Log the action
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.UPDATE,
            content_type='User',
            object_id=str(user.id),
            object_repr=str(user),
            action_details=f"Updated user: {user.get_full_name()} ({user.email})"
        )
    
    def perform_destroy(self, instance):
        # Log the action before deleting
        AuditLog.objects.create(
            user=self.request.user,
            action_type=AuditLog.ActionType.DELETE,
            content_type='User',
            object_id=str(instance.id),
            object_repr=str(instance),
            action_details=f"Deleted user: {instance.get_full_name()} ({instance.email})"
        )
        
        instance.delete()
    
    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def change_password(self, request, pk=None):
        user = self.get_object()
        
        # Only admins can change other users' passwords
        if user != request.user and not request.user.is_admin:
            return Response(
                {"detail": "You do not have permission to change this user's password."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        serializer = self.get_serializer(data=request.data)
        
        if serializer.is_valid():
            # Check old password
            if not user.check_password(serializer.validated_data['old_password']):
                return Response(
                    {"old_password": ["Wrong password."]},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Set new password
            user.set_password(serializer.validated_data['new_password'])
            user.save()
            
            # Log the action
            AuditLog.objects.create(
                user=request.user,
                action_type=AuditLog.ActionType.UPDATE,
                content_type='User',
                object_id=str(user.id),
                object_repr=str(user),
                action_details=f"Changed password for user: {user.get_full_name()} ({user.email})"
            )
            
            return Response({"status": "password changed"})
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated])
    def me(self, request):
        """
        Get the current user's profile
        """
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated])
    def lecturers(self, request):
        """
        Get all lecturers
        """
        lecturers = User.objects.filter(role=User.Role.LECTURER)
        serializer = self.get_serializer(lecturers, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated])
    def students(self, request):
        """
        Get all students
        """
        students = User.objects.filter(role=User.Role.STUDENT)
        serializer = self.get_serializer(students, many=True)
        return Response(serializer.data)