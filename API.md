# StudentOS REST API Documentation

Base URL: `http://localhost:3000` (or your production deployment URL)

Interactive Swagger / OpenAPI UI is available at **`/docs`**, and the raw OpenAPI 3.0.3 schema is served at **`/api/docs/openapi.json`**.

---

## Authentication & Security

- **Access Token**: Short-lived JWT (`15m`, HS256), returned in the login/refresh response and stored in an `HttpOnly` cookie (`studentos_access_token`).
- **Refresh Token**: Long-lived JWT (`7d`, HS256), hashed with SHA-256 and stored in PostgreSQL (`RefreshToken` table) plus an `HttpOnly` cookie (`studentos_refresh_token`). Rotated on `/api/auth/refresh` and revoked on `/api/auth/logout`.
- **API Clients (Swagger / Postman / cURL)**: Pass `Authorization: Bearer <accessToken>` or rely on cookies.
- **Role-Based Access Control (RBAC)**:
  - `ADMIN`: Full access to dashboard analytics, student CRUD, course CRUD, enrollments, and audit logs.
  - `STUDENT`: Restricted to `/api/student/me`, `/api/student/courses`, and read-only course catalog (`GET /api/courses`).
- **Error Format**:
  ```json
  {
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Input validation failed.",
      "details": { "email": "Enter a valid institutional email address." }
    }
  }
  ```

---

## Endpoints

### 1. System Health

#### `GET /api/health`
Checks PostgreSQL connectivity.
- **Auth**: Public
- **200 OK**: `{ "status": "ok", "database": "connected", "timestamp": "..." }`
- **503 Service Unavailable**: `{ "status": "error", "database": "disconnected" }`

---

### 2. Authentication

#### `POST /api/auth/login`
Rate-limited (15 attempts / 15 min per IP). Verifies bcrypt password hash and issues JWT access & refresh tokens.
- **Body**:
  ```json
  {
    "email": "admin@studentos.edu",
    "password": "Admin@123"
  }
  ```
- **200 OK**:
  ```json
  {
    "user": {
      "id": "...",
      "email": "admin@studentos.edu",
      "name": "Dr. Kavinda Silva",
      "role": "ADMIN",
      "title": "Academic Registrar"
    },
    "accessToken": "<jwt>",
    "refreshToken": "<jwt>"
  }
  ```
- **401 Unauthorized** / **429 Too Many Requests**

#### `POST /api/auth/refresh`
Rotates the refresh token (revokes old token in DB and issues a new pair).
- **Body (optional if cookie present)**: `{ "refreshToken": "<jwt>" }`
- **200 OK**: `{ "user": {...}, "accessToken": "<jwt>", "refreshToken": "<jwt>" }`
- **401 Unauthorized**

#### `POST /api/auth/logout`
Revokes the active refresh token in PostgreSQL and clears `HttpOnly` cookies.
- **Body (optional if cookie present)**: `{ "refreshToken": "<jwt>" }`
- **200 OK**: `{ "message": "Logged out successfully." }`

#### `GET /api/auth/me`
Returns the authenticated user's profile.
- **Auth**: `ADMIN` or `STUDENT`
- **200 OK**: `{ "user": { "id": "...", "email": "...", "name": "...", "role": "..." } }`

#### `POST /api/auth/change-password`
Rate-limited password update for authenticated `ADMIN` or `STUDENT` users. Revokes prior active refresh tokens and rotates session cookies.
- **Body**: `{ "currentPassword": "...", "newPassword": "NewPass123", "confirmPassword": "NewPass123" }`
- **200 OK**: `{ "message": "Password updated successfully." }`
- **400 Bad Request**: Current password mismatch or policy failure.

---

### 3. Admin Dashboard & Audit Logs

#### `GET /api/dashboard/stats`
Returns institution KPIs, department distribution, recent students, and recent activity.
- **Auth**: `ADMIN` only
- **200 OK**: `{ "metrics": {...}, "departmentBreakdown": [...], "recentStudents": [...], "activities": [...] }`

#### `GET /api/audit-logs?limit=20`
Lists recent system audit log events.
- **Auth**: `ADMIN` only
- **200 OK**: `{ "data": [...] }`

---

### 4. Students Management (Admin Only)

#### `GET /api/students`
Lists students with search, filters, and pagination.
- **Query Params**: `search`, `status` (`ALL` | `ACTIVE` | `INACTIVE` | `GRADUATED`), `department`, `page` (default `1`), `limit` (default `8`)
- **200 OK**: `{ "data": [...], "pagination": { "page": 1, "limit": 8, "total": 12, "totalPages": 2 } }`

#### `POST /api/students`
Creates a `User` (hashed password, defaults to `Student@123` if omitted) and `Student` record inside a DB transaction.
- **Body**:
  ```json
  {
    "firstName": "Kamal",
    "lastName": "Perera",
    "email": "kamal.p@studentos.edu",
    "department": "Computer Science",
    "cohort": "Fall 2026",
    "gpa": 3.7,
    "attendanceRate": 94,
    "status": "ACTIVE"
  }
  ```
- **201 Created**: `{ "data": { ... } }`
- **400 Validation Error** / **409 Conflict**

#### `GET /api/students/:id`
Returns full student profile and enrolled courses.

#### `PATCH /api/students/:id`
Updates student fields and synced user metadata.

#### `DELETE /api/students/:id`
Deletes student and linked user account (cascades enrollments).

---

### 5. Courses Management

#### `GET /api/courses`
- **Auth**: `ADMIN` or `STUDENT`
- **Query Params**: `search`, `department`, `status` (`ALL` | `OPEN` | `FULL` | `DRAFT` | `ARCHIVED`), `page`, `limit`
- **200 OK**: `{ "data": [...], "pagination": {...} }`

#### `POST /api/courses` (`ADMIN` only)
Creates a new course.
- **Body**: `{ "code": "CS-320", "title": "Database Internals", "department": "Computer Science", "instructor": "Dr. Arjuna Mendis", "credits": 4, "capacity": 30, "schedule": "Tue / Thu · 10:00 – 11:30", "semester": "Fall 2026", "status": "OPEN", "description": "..." }`

#### `GET /api/courses/:id` (`ADMIN` only)
Returns course metadata and enrolled student roster.

#### `PATCH /api/courses/:id` (`ADMIN` only)
Updates course fields.

#### `DELETE /api/courses/:id` (`ADMIN` only)
Deletes course and cascading enrollments.

---

### 6. Enrollments (Admin Only)

#### `GET /api/enrollments`
Lists enrollments with search, course/status filters, and pagination.
- **Query Params**: `search`, `courseId`, `status` (`ALL` | `ENROLLED` | `COMPLETED` | `DROPPED`), `page` (default `1`), `limit` (default `10`)
- **200 OK**: `{ "data": [...], "pagination": {...} }`

#### `POST /api/enrollments`
Enrolls a student in a course after checking course status (`OPEN`), duplicate enrollment (`409`), and seat capacity (`400`).
- **Body**: `{ "studentId": "...", "courseId": "..." }`
- **201 Created**: `{ "data": { ... } }`

#### `PATCH /api/enrollments/:id`
Updates `status` (`ENROLLED` | `COMPLETED` | `DROPPED`), `grade`, or `progress`.

#### `DELETE /api/enrollments/:id`
Removes an enrollment.

---

### 7. Student Portal (Student Role Only)

#### `GET /api/student/me`
Returns the authenticated student's own profile and enrollments.

#### `PATCH /api/student/me`
Updates only editable personal fields (`firstName`, `lastName`, `phone`, `address`, `emergencyContact`). Institutional fields (`email`, `gpa`, `department`, `status`, `studentCode`) cannot be altered by students.

#### `GET /api/student/courses`
Returns the authenticated student's enrolled courses with progress and grades.

#### `POST /api/student/enroll`
Self-enrolls the authenticated active student into an `OPEN` course with available capacity (`201 Created`, or `409 Conflict` if full/already enrolled).
- **Body**: `{ "courseId": "..." }`

#### `DELETE /api/student/enroll/:id`
Drops an active (`ENROLLED`) enrollment owned by the authenticated student and frees a seat (`OPEN` if previously `FULL`).

---

### 8. Announcements & Campus Notices

#### `GET /api/announcements` (`ADMIN` or `STUDENT`)
Lists notices ordered by `pinned DESC, createdAt DESC`. Students automatically receive only `ALL` notices and notices targeting their enrolled `department`.
- **Query Params**: `category` (`GENERAL` | `ACADEMIC` | `EXAM` | `EVENT`), `pinned` (`true`), `limit` (default `20`, max `50`)

#### `POST /api/announcements` (`ADMIN` only)
Creates and publishes a new notice (`201 Created`).

#### `PATCH /api/announcements/:id` (`ADMIN` only)
Updates title, content, category, target department, or pin state.

#### `DELETE /api/announcements/:id` (`ADMIN` only)
Deletes an announcement.

---

### 9. Attendance Tracking

#### `GET /api/attendance` (`ADMIN` or `STUDENT`)
Retrieves attendance records. `ADMIN` can filter by `courseId`, `date` (`YYYY-MM-DD`), and `studentId`; `STUDENT` receives only their own records.

#### `POST /api/attendance` (`ADMIN` only)
Upserts batch session attendance for a `courseId` and `date` inside a database transaction and recalculates each affected student's cumulative `attendanceRate`.
- **Body**: `{ "courseId": "...", "date": "2026-10-14", "records": [{ "studentId": "...", "status": "PRESENT", "note": null }] }`
