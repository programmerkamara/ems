from rest_framework import serializers
from .models import (
    Grade, GradeChangeRequest, ExamTimetable, ExamSession,
    ResultVerification, SemesterResult, AuditLog
)
from core.serializers import EnrollmentSerializer, CourseOfferingSerializer

class GradeSerializer(serializers.ModelSerializer):
    enrollment_details = serializers.SerializerMethodField()
    ca_submitted_by_name = serializers.ReadOnlyField(source='ca_submitted_by.get_full_name')
    exam_submitted_by_name = serializers.ReadOnlyField(source='exam_submitted_by.get_full_name')
    validated_by_name = serializers.ReadOnlyField(source='validated_by.get_full_name')
    approved_by_name = serializers.ReadOnlyField(source='approved_by.get_full_name')
    special_status_display = serializers.ReadOnlyField(source='get_special_status_display')
    
    class Meta:
        model = Grade
        fields = '__all__'
        read_only_fields = [
            'total_score', 'letter_grade', 'grade_point', 'is_validated',
            'validated_by', 'validated_at', 'is_approved', 'approved_by',
            'approved_at', 'is_published', 'published_at', 'verification_code',
            'qr_code', 'created_at', 'updated_at'
        ]
    
    def get_enrollment_details(self, obj):
        return {
            'id': obj.enrollment.id,
            'student_name': obj.enrollment.student.get_full_name(),
            'student_id': obj.enrollment.student.student_id,
            'course_code': obj.enrollment.course_offering.course.code,
            'course_title': obj.enrollment.course_offering.course.title,
            'semester': str(obj.enrollment.course_offering.semester),
            'campus': obj.enrollment.course_offering.campus.name,
            'is_eligible_for_exam': obj.enrollment.is_eligible_for_exam,
            'attendance_percentage': obj.enrollment.attendance_percentage
        }

class CAGradeSubmissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Grade
        fields = ['enrollment', 'ca_score', 'special_status']
        read_only_fields = ['special_status']

class ExamGradeSubmissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Grade
        fields = ['enrollment', 'exam_score', 'special_status']

class SpecialGradeSubmissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Grade
        fields = ['enrollment', 'special_status']

class GradeValidationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Grade
        fields = ['id', 'is_validated']
        read_only_fields = ['id']

class GradeApprovalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Grade
        fields = ['id', 'is_approved']
        read_only_fields = ['id']

class GradePublishSerializer(serializers.ModelSerializer):
    class Meta:
        model = Grade
        fields = ['id', 'is_published']
        read_only_fields = ['id']

class GradeChangeRequestSerializer(serializers.ModelSerializer):
    grade_details = serializers.SerializerMethodField()
    requested_by_name = serializers.ReadOnlyField(source='requested_by.get_full_name')
    reviewed_by_name = serializers.ReadOnlyField(source='reviewed_by.get_full_name')
    status_display = serializers.ReadOnlyField(source='get_status_display')
    
    class Meta:
        model = GradeChangeRequest
        fields = '__all__'
        read_only_fields = ['requested_by', 'requested_at', 'status', 'reviewed_by', 'reviewed_at']
    
    def get_grade_details(self, obj):
        return {
            'id': obj.grade.id,
            'student_name': obj.grade.enrollment.student.get_full_name(),
            'student_id': obj.grade.enrollment.student.student_id,
            'course_code': obj.grade.enrollment.course_offering.course.code,
            'course_title': obj.grade.enrollment.course_offering.course.title,
            'current_ca_score': obj.grade.ca_score,
            'current_exam_score': obj.grade.exam_score,
            'current_total_score': obj.grade.total_score,
            'current_letter_grade': obj.grade.letter_grade,
            'current_special_status': obj.grade.get_special_status_display()
        }

class GradeChangeReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = GradeChangeRequest
        fields = ['id', 'status', 'review_comments']
        read_only_fields = ['id']

class ExamTimetableSerializer(serializers.ModelSerializer):
    semester_name = serializers.ReadOnlyField(source='semester.__str__')
    campus_name = serializers.ReadOnlyField(source='campus.name')
    created_by_name = serializers.ReadOnlyField(source='created_by.get_full_name')
    
    class Meta:
        model = ExamTimetable
        fields = '__all__'
        read_only_fields = ['created_by', 'created_at', 'updated_at', 'published_at']

class ExamSessionSerializer(serializers.ModelSerializer):
    timetable_details = serializers.SerializerMethodField()
    course_offering_details = serializers.SerializerMethodField()
    invigilators_details = serializers.SerializerMethodField()
    
    class Meta:
        model = ExamSession
        fields = '__all__'
    
    def get_timetable_details(self, obj):
        return {
            'id': obj.timetable.id,
            'title': obj.timetable.title,
            'semester': str(obj.timetable.semester),
            'campus': obj.timetable.campus.name
        }
    
    def get_course_offering_details(self, obj):
        return {
            'id': obj.course_offering.id,
            'course_code': obj.course_offering.course.code,
            'course_title': obj.course_offering.course.title,
            'credit_hours': obj.course_offering.course.credit_hours
        }
    
    def get_invigilators_details(self, obj):
        return [
            {
                'id': invigilator.id,
                'name': invigilator.get_full_name(),
                'email': invigilator.email
            }
            for invigilator in obj.invigilators.all()
        ]

class ResultVerificationSerializer(serializers.ModelSerializer):
    grade_details = serializers.SerializerMethodField()
    verified_by_name = serializers.ReadOnlyField(source='verified_by.get_full_name')
    
    class Meta:
        model = ResultVerification
        fields = '__all__'
        read_only_fields = ['verified_at', 'ip_address', 'user_agent', 'is_valid']
    
    def get_grade_details(self, obj):
        if obj.is_valid:
            return {
                'student_name': obj.grade.enrollment.student.get_full_name(),
                'student_id': obj.grade.enrollment.student.student_id,
                'course_code': obj.grade.enrollment.course_offering.course.code,
                'course_title': obj.grade.enrollment.course_offering.course.title,
                'semester': str(obj.grade.enrollment.course_offering.semester),
                'ca_score': obj.grade.ca_score,
                'exam_score': obj.grade.exam_score,
                'total_score': obj.grade.total_score,
                'letter_grade': obj.grade.letter_grade,
                'special_status': obj.grade.get_special_status_display()
            }
        return None

class SemesterResultSerializer(serializers.ModelSerializer):
    student_details = serializers.SerializerMethodField()
    semester_name = serializers.ReadOnlyField(source='semester.__str__')
    program_name = serializers.ReadOnlyField(source='program.name')
    
    class Meta:
        model = SemesterResult
        fields = '__all__'
        read_only_fields = ['verification_code', 'qr_code', 'is_published', 'published_at', 'created_at', 'updated_at']
    
    def get_student_details(self, obj):
        return {
            'id': obj.student.id,
            'name': obj.student.get_full_name(),
            'student_id': obj.student.student_id,
            'email': obj.student.email
        }

class AuditLogSerializer(serializers.ModelSerializer):
    user_name = serializers.ReadOnlyField(source='user.get_full_name')
    action_type_display = serializers.ReadOnlyField(source='get_action_type_display')
    
    class Meta:
        model = AuditLog
        fields = '__all__'
        read_only_fields = ['user', 'action_type', 'action_time', 'ip_address', 'user_agent', 'content_type', 'object_id', 'object_repr', 'action_details']