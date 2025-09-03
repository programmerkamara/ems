#!/bin/bash

# Exit on error
set -e

echo "Running backend tests..."
cd backend
python manage.py test

echo "Running frontend tests..."
cd ../frontend
npm test -- --watchAll=false

echo "All tests completed successfully!"