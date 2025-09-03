import os
import sys
import django
from pathlib import Path

# Add the backend directory to the Python path
backend_path = Path("uems/backend")
sys.path.insert(0, str(backend_path.absolute()))

# Set up Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'uems_project.settings')

try:
    django.setup()
    print("Django setup successful!")
    
    # Import models to test
    from django.contrib.auth import get_user_model
    from core.models import Campus, Faculty, Department
    
    User = get_user_model()
    
    print("Models imported successfully!")
    print(f"User model: {User.__name__}")
    print(f"Campus model: {Campus.__name__}")
    print(f"Faculty model: {Faculty.__name__}")
    print(f"Department model: {Department.__name__}")
    
except Exception as e:
    print(f"Error: {e}")
    sys.exit(1)

print("All tests passed!")