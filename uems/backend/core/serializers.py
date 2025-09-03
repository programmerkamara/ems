from rest_framework import serializers
from .models import (
    Campus, Faculty, Department, Program, AcademicYear, Semester,
    Course, CourseOffering, Enrollment, AttendanceRecord
)
from users.serializers import UserSerializer

class CampusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Campus
        fields = '__all__'

class FacultySerializer(serializers.ModelSerializer):
    campus_name = serializers.ReadOnlyField(source='campus.name')
    dean_name = serializers.ReadOnlyField(source='dean.get_full_name')
    
    class Meta:
        model = Faculty
        fields = '__all__'

class DepartmentSerializer(serializers.ModelSerializer):
    faculty_name = serializers.ReadOnlyField(source='faculty.name')
    head_name = serializers.ReadOnlyField(source='head.get_full_name')
    
    class Meta:
        model = Department
        fields = '__all__'

class ProgramSerializer(serializers.ModelSerializer):
    department_name = serializers.ReadOnlyField(source='department.name')
    level_display = serializers.ReadOnlyField(source='get_level_display')
    coordinator_name = serializers.ReadOnlyField(source='coordinator.get_full_name')
    
    class Meta:
        model = Program
        fields = '__all__'

class AcademicYearSerializer(serializers.ModelSerializer):
    class Meta:
        model = AcademicYear
        fields = '__all__'

class SemesterSerializer(serializers.ModelSerializer):
    academic_year_name = serializers.ReadOnlyField(source='academic_year.name')
    semester_type_display = serializers.ReadOnlyField(source='get_semester_type_display')
    
    class Meta:
        model = Semester
        fields = '__all__'

class CourseSerializer(serializers.ModelSerializer):
    department_name = serializers.ReadOnlyField(source='department.name')
    programs_list = serializers.SerializerMethodField()
    prerequisites_list = serializers.SerializerMethodField()
    
    class Meta:
        model = Course
        fields = '__all__'
    
    def get_programs_list(self, obj):
        return [{'id': p.id, 'name': p.name, 'code': p.code} for p in obj.programs.all()]
    
    def get_prerequisites_list(self, obj):
        return [{'id': p.id, 'code': p.code, 'title': p.title} for p in obj.prerequisites.all()]

class CourseOfferingSerializer(serializers.ModelSerializer):
    course_details = serializers.SerializerMethodField()
    semester_details = serializers.SerializerMethodField()
    campus_name = serializers.ReadOnlyField(source='campus.name')
    lecturer_name = serializers.ReadOnlyField(source='lecturer.get_full_name')
    data_entry_officer_name = serializers.ReadOnlyField(source='data_entry_officer.get_full_name')
    
    class Meta:
        model = CourseOffering
        fields = '__all__'
    
    def get_course_details(self, obj):
        return {
            'id': obj.course.id,
            'code': obj.course.code,
            'title': obj.course.title,
            'credit_hours': obj.course.credit_hours
        }
    
    def get_semester_details(self, obj):
        return {
            'id': obj.semester.id,
            'academic_year': obj.semester.academic_year.name,
            'semester_type': obj.semester.get_semester_type_display()
        }

class EnrollmentSerializer(serializers.ModelSerializer):
    student_details = serializers.SerializerMethodField()
    course_offering_details = serializers.SerializerMethodField()
    
    class Meta:
        model = Enrollment
        fields = '__all__'
    
    def get_student_details(self, obj):
        return {
            'id': obj.student.id,
            'name': obj.student.get_full_name(),
            'student_id': obj.student.student_id,
            'email': obj.student.email
        }
    
    def get_course_offering_details(self, obj):
        return {
            'id': obj.course_offering.id,
            'course_code': obj.course_offering.course.code,
            'course_title': obj.course_offering.course.title,
            'semester': str(obj.course_offering.semester),
            'campus': obj.course_offering.campus.name
        }

class AttendanceRecordSerializer(serializers.ModelSerializer):
    enrollment_details = serializers.SerializerMethodField()
    recorded_by_name = serializers.ReadOnlyField(source='recorded_by.get_full_name')
    
    class Meta:
        model = AttendanceRecord
        fields = '__all__'
    
    def get_enrollment_details(self, obj):
        return {
            'id': obj.enrollment.id,
            'student_name': obj.enrollment.student.get_full_name(),
            'student_id': obj.enrollment.student.student_id,
            'course_code': obj.enrollment.course_offering.course.code,
            'course_title': obj.enrollment.course_offering.course.title
        }

class BulkAttendanceSerializer(serializers.Serializer):
    date = serializers.DateField(required=True)
    course_offering_id = serializers.IntegerField(required=True)
    attendance_data = serializers.ListField(
        child=serializers.DictField(
            child=serializers.BooleanField(),
            allow_empty=False
        )
    )