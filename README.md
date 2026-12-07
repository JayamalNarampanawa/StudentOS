# StudentOS — Student Management System

Modern, minimal Next.js (App Router, TypeScript, Tailwind CSS) frontend for the YMBA FutureGen Technical Assessment.

## Features

- **Authentication & Role-Based Routing**: JWT-structured session handling with protected routes for `ADMIN` and `STUDENT` roles.
- **Admin Console**:
  - **Overview (`/dashboard`)**: Live KPI statistics, enrollment & completion trend chart (`6M` / `1Y`), department distribution, and recent student records.
  - **Students (`/students`)**: Search by name/email/ID, filter by department and status, pagination, CSV export, create/edit student modal, delete confirmation, and a slide-over student profile drawer with course enrollment management.
  - **Courses (`/courses`)**: Search by code/title/instructor, filter by department and status, seat capacity tracking, create/edit/delete courses, and a slide-over course roster drawer for enrolling/unenrolling students.
- **Student Portal**:
  - **My Courses (`/student`)**: Personal academic summary, enrolled courses, schedules, progress, and grades.
  - **My Profile (`/student/profile`)**: View institutional details and update personal contact information.

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env.local
   ```

3. **Run the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

4. **Build for production**
   ```bash
   npm run build
   npm run start
   ```

## Test Login Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@studentos.edu` | `Admin@123` |
| **Student** | `amara.perera@studentos.edu` | `Student@123` |
