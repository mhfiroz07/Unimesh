# UNIMESH

### University Academic Management & Student Collaboration Platform

**Connect. Collaborate. Excel.**

UNIMESH is a web-based academic management platform designed to simplify university academic activities and improve communication between students, faculty members, and academic administrators.

## Project Objectives

- Provide a centralized digital class routine.
- Display real-time class status.
- Improve communication between students and faculty.
- Manage faculty availability and appointment bookings.
- Allow students to submit class-related issue reports.
- Track academic deadlines and important notices.
- Simulate academic performance using GPA and CGPA calculations.
- Provide smart academic assistance.
- Help students find suitable project teammates.

## Core Modules

### Student Portal
- Student registration and login
- Course information
- Class routine
- Live class status
- Class issue reporting
- Academic deadline tracking
- GPA/CGPA simulator
- Project team matching

### Faculty Portal
- Faculty dashboard
- Availability management
- Appointment requests
- Class schedule
- Student issue reports

### Admin Portal
- User management
- Course management
- Routine management
- Notice management
- Academic data management

### Smart Academic Features
- Deadline Radar
- Academic Performance Simulator
- Smart Academic Assistance
- Smart Project Matcher

## Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Structure |
| CSS3 | Interface design |
| Vanilla JavaScript | Application logic |
| Firebase Authentication | Authentication |
| Cloud Firestore | Database |
| Git & GitHub | Version control |
| Vercel | Deployment |

## Project Structure

```text
Unimesh/
├── public/
├── data/
├── docs/
├── tests/
├── firestore.rules
├── firebase.json
├── vercel.json
└── README.md
```

## Development Status

UNIMESH is currently under active development.

Features will be implemented incrementally, tested, and documented throughout the development process.

## Installation and Setup

1. Clone the repository.
2. Configure your own Firebase project.
3. Enable Email/Password Authentication.
4. Create a Cloud Firestore database.
5. Configure `public/firebase.js`.
6. Deploy the Firestore security rules.
7. Open the application using a local development server.

## Deployment

The application is configured for deployment using Vercel.

The deployment output directory is `public`.

## Security

- Role-based access control.
- Protected student information.
- Server-generated timestamps.
- Firestore security rules.
- No private credentials in public source files.

## License

Project licensing and third-party dependencies will be documented before public release.