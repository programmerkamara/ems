#!/bin/bash

# Exit on error
set -e

# Create necessary directories
mkdir -p nginx/certbot/conf
mkdir -p nginx/certbot/www

# Copy environment file
if [ ! -f .env ]; then
    cp .env.example .env
    echo "Please update the .env file with your configuration"
fi

# Create Docker network
docker network create uems_network 2>/dev/null || true

# Build and start containers
docker-compose build
docker-compose up -d

# Create superuser
echo "Creating superuser..."
docker-compose exec backend python manage.py createsuperuser

echo "UniMak Examination Management System is now running!"
echo "Backend: http://localhost:8000"
echo "Frontend: http://localhost:3000"
echo "Admin: http://localhost:8000/admin"