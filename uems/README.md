# UniMak Examination Management System (UEMS)

A secure, scalable, and globally aligned platform designed for the University of Makeni (UniMak) to manage the examination process.

## Overview

The UniMak Examination Management System (UEMS) provides role-specific dashboards for administrators, lecturers, quality assurance officers, deans, data entry officers, students, and external verifiers. The system enforces role-based access control, ensures grade integrity, supports multi-campus operations, and provides transparent, verifiable result dissemination.

## Key Features

- **Role-Based Access Control (RBAC)** with multi-factor authentication
- **Multi-campus integration** with centralized oversight
- **Grade Integrity Workflows**: entry → submission → validation → approval → publication
- **Exam Timetable Management**: standardized, automated, and exportable to PDF/Excel
- **Attendance-Linked Eligibility**: ensures only eligible students sit for exams
- **Automated Grade Computation**: CA (20%) + Exam (80%) + special grades
- **Audit Logging & Accountability**: every user action tracked
- **Result Dissemination & Verification**: real-time publishing with QR/unique code authentication
- **Comprehensive Reporting & Analytics**: performance insights at all levels
- **Compliance & Security**: GDPR, FERPA, ISO 27001 aligned
- **Offline Functionality**: work offline with automatic synchronization when back online
- **Progressive Web App (PWA)**: install as a native app on mobile and desktop devices
- **Data Import/Export**: flexible data import and export in multiple formats (CSV, Excel, PDF, JSON)
- **QR Code Verification**: secure result verification using QR codes
- **Responsive Design**: works seamlessly on all devices (desktop, tablet, mobile)

## Technology Stack

### Backend
- Django (Python)
- Django REST Framework
- PostgreSQL
- JWT Authentication
- Redis (for caching)

### Frontend
- React.js
- TypeScript
- Material-UI
- Redux Toolkit
- Chart.js
- Formik & Yup

## Project Structure

```
uems/
├── backend/               # Django backend
│   ├── authentication/    # Authentication app
│   ├── core/              # Core models and functionality
│   ├── examination/       # Examination management
│   ├── users/             # User management
│   └── uems_project/      # Project settings
└── frontend/              # React frontend
    ├── public/            # Static files
    └── src/               # Source code
        ├── components/    # Reusable components
        ├── layouts/       # Layout components
        ├── pages/         # Page components
        ├── redux/         # Redux store and slices
        └── utils/         # Utility functions
```

## Role-Specific Dashboards

- **University Admin**: Full system-wide administration
- **Campus Admin**: Campus-specific administration
- **Lecturer**: Enter Continuous Assessment (CA) grades (20%)
- **Data Entry Officer**: Enter exam scores (80%)
- **Quality Assurance**: Validate grades and detect anomalies
- **Dean / Head of Department**: Approve departmental or faculty results
- **Student**: Securely view personal results in real-time
- **External Verifier**: Verify results using unique codes or QR scans

## Offline Functionality

The UniMak Examination Management System includes comprehensive offline support, allowing users to continue working even without an internet connection:

### Key Offline Features

- **Offline Data Access**: Critical data is cached locally for offline access
- **Offline Form Submission**: Forms submitted while offline are queued and automatically synchronized when back online
- **Background Synchronization**: Data is synchronized in the background when connectivity is restored
- **Conflict Resolution**: Smart conflict resolution strategies when online and offline changes conflict
- **Offline Indicators**: Clear UI indicators show when working in offline mode
- **Service Worker Caching**: Static assets and API responses are cached for offline use
- **IndexedDB Storage**: Structured data storage for complex offline data requirements
- **Persistent Storage**: Data persists across browser sessions and device restarts

### Progressive Web App (PWA)

The system is implemented as a Progressive Web App, providing:

- **Installable Experience**: Install the app on mobile and desktop devices
- **Offline Access**: Full functionality even without an internet connection
- **Push Notifications**: Receive important alerts and notifications
- **Background Sync**: Automatically synchronize data when back online
- **App-like Experience**: Full-screen mode without browser UI
- **Fast Loading**: Cached resources load instantly on repeat visits

## Getting Started

### Prerequisites

- Python 3.8+
- Node.js 14+
- PostgreSQL
- Redis

### Backend Setup

```bash
# Navigate to backend directory
cd uems/backend

# Create a virtual environment
python -m venv venv

# Activate the virtual environment
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run migrations
python manage.py migrate

# Create a superuser
python manage.py createsuperuser

# Run the development server
python manage.py runserver
```

### Frontend Setup

```bash
# Navigate to frontend directory
cd uems/frontend

# Install dependencies
npm install

# Run the development server
npm start
```

## Deployment

The application can be deployed using Docker and Docker Compose for containerization.

```bash
# Build and start containers
docker-compose up -d --build
```

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgements

- University of Makeni for their collaboration and requirements
- NinjaTech AI team for development support