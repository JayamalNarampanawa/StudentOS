export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "StudentOS REST API",
    version: "1.0.0",
    description:
      "Student Management System API for YMBA FutureGen Technical Assessment. Supports JWT authentication (access & refresh tokens), role-based access control (ADMIN, STUDENT), student/course CRUD, enrollments, audit logs, and student self-service.",
  },
  servers: [
    {
      url: "/",
      description: "Current host (Production / Local)",
    },
    {
      url: "http://localhost:3000",
      description: "Local / Docker Server",
    },
  ],
  tags: [
    { name: "System", description: "Health & diagnostics" },
    { name: "Auth", description: "JWT authentication & session management" },
    { name: "Admin Dashboard", description: "Institution-wide analytics & audit logs" },
    { name: "Students", description: "Admin student management (CRUD)" },
    { name: "Courses", description: "Course catalog & roster management" },
    { name: "Enrollments", description: "Student-to-course enrollment management" },
    { name: "Student Portal", description: "Self-service endpoints for authenticated students" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "Access JWT returned from POST /api/auth/login",
      },
      cookieAuth: {
        type: "apiKey",
        in: "cookie",
        name: "studentos_access_token",
        description: "HttpOnly access cookie set automatically on login",
      },
    },
    schemas: {
      ErrorResponse: {
        type: "object",
        properties: {
          error: {
            type: "object",
            properties: {
              code: { type: "string" },
              message: { type: "string" },
              details: { type: "object", additionalProperties: { type: "string" } },
            },
          },
        },
      },
      LoginRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", format: "email", example: "admin@studentos.edu" },
          password: { type: "string", example: "Admin@123" },
        },
      },
      AuthUser: {
        type: "object",
        properties: {
          id: { type: "string" },
          email: { type: "string" },
          name: { type: "string" },
          role: { type: "string", enum: ["ADMIN", "STUDENT"] },
          studentId: { type: "string" },
          title: { type: "string" },
        },
      },
      StudentInput: {
        type: "object",
        required: ["firstName", "lastName", "email", "department", "cohort"],
        properties: {
          firstName: { type: "string", example: "Kamal" },
          lastName: { type: "string", example: "Perera" },
          email: { type: "string", format: "email", example: "kamal.p@studentos.edu" },
          password: { type: "string", example: "Student@123" },
          phone: { type: "string", example: "+94 77 123 4567" },
          department: { type: "string", example: "Computer Science" },
          cohort: { type: "string", example: "Fall 2026" },
          gpa: { type: "number", minimum: 0, maximum: 4, example: 3.7 },
          attendanceRate: { type: "integer", minimum: 0, maximum: 100, example: 94 },
          status: { type: "string", enum: ["ACTIVE", "INACTIVE", "GRADUATED"] },
          address: { type: "string" },
          emergencyContact: { type: "string" },
        },
      },
      CourseInput: {
        type: "object",
        required: ["code", "title", "department", "instructor", "credits", "capacity"],
        properties: {
          code: { type: "string", example: "CS-320" },
          title: { type: "string", example: "Database Internals" },
          department: { type: "string", example: "Computer Science" },
          instructor: { type: "string", example: "Dr. Arjuna Mendis" },
          credits: { type: "integer", minimum: 1, maximum: 10, example: 4 },
          capacity: { type: "integer", minimum: 1, maximum: 500, example: 30 },
          schedule: { type: "string", example: "Tue / Thu · 10:00 – 11:30" },
          semester: { type: "string", example: "Fall 2026" },
          status: { type: "string", enum: ["OPEN", "FULL", "DRAFT", "ARCHIVED"] },
          description: { type: "string" },
        },
      },
      EnrollmentInput: {
        type: "object",
        required: ["studentId", "courseId"],
        properties: {
          studentId: { type: "string" },
          courseId: { type: "string" },
        },
      },
      SelfProfileUpdate: {
        type: "object",
        required: ["firstName", "lastName", "phone"],
        properties: {
          firstName: { type: "string" },
          lastName: { type: "string" },
          phone: { type: "string" },
          address: { type: "string" },
          emergencyContact: { type: "string" },
        },
      },
      AnnouncementInput: {
        type: "object",
        required: ["title", "content"],
        properties: {
          title: { type: "string", example: "Fall 2026 Mid-Term Schedule" },
          content: { type: "string" },
          category: { type: "string", enum: ["GENERAL", "ACADEMIC", "EXAM", "EVENT"] },
          targetDepartment: { type: "string", example: "ALL" },
          pinned: { type: "boolean", example: false },
        },
      },
      BatchAttendanceInput: {
        type: "object",
        required: ["courseId", "date", "records"],
        properties: {
          courseId: { type: "string" },
          date: { type: "string", example: "2026-10-14" },
          records: {
            type: "array",
            items: {
              type: "object",
              required: ["studentId", "status"],
              properties: {
                studentId: { type: "string" },
                status: { type: "string", enum: ["PRESENT", "ABSENT", "LATE", "EXCUSED"] },
                note: { type: "string", nullable: true },
              },
            },
          },
        },
      },
    },
  },
  paths: {
    "/api/health": {
      get: {
        tags: ["System"],
        summary: "Database and application health check",
        responses: {
          "200": { description: "Healthy" },
          "503": { description: "Database unreachable" },
        },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Authenticate with email and password",
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/LoginRequest" } },
          },
        },
        responses: {
          "200": { description: "Authenticated; returns user, accessToken, refreshToken and sets HttpOnly cookies" },
          "400": { description: "Validation error" },
          "401": { description: "Invalid credentials" },
          "429": { description: "Rate limit exceeded" },
        },
      },
    },
    "/api/auth/refresh": {
      post: {
        tags: ["Auth"],
        summary: "Rotate refresh token and issue a fresh access token",
        requestBody: {
          required: false,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: { refreshToken: { type: "string" } },
              },
            },
          },
        },
        responses: {
          "200": { description: "Token rotated successfully" },
          "401": { description: "Missing, expired, or revoked refresh token" },
        },
      },
    },
    "/api/auth/logout": {
      post: {
        tags: ["Auth"],
        summary: "Revoke refresh token and clear session cookies",
        responses: { "200": { description: "Logged out" } },
      },
    },
    "/api/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Get current authenticated user profile",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: {
          "200": { description: "Authenticated user info" },
          "401": { description: "Unauthorized" },
        },
      },
    },
    "/api/auth/change-password": {
      post: {
        tags: ["Auth"],
        summary: "Change authenticated user's password and rotate session",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["currentPassword", "newPassword", "confirmPassword"],
                properties: {
                  currentPassword: { type: "string" },
                  newPassword: { type: "string", minLength: 8 },
                  confirmPassword: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Password updated" },
          "400": { description: "Validation error or incorrect current password" },
          "401": { description: "Unauthorized" },
        },
      },
    },
    "/api/dashboard/stats": {
      get: {
        tags: ["Admin Dashboard"],
        summary: "Get dashboard KPIs, department distribution, and recent students (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: {
          "200": { description: "Dashboard metrics" },
          "401": { description: "Unauthorized" },
          "403": { description: "Forbidden (Admin role required)" },
        },
      },
    },
    "/api/audit-logs": {
      get: {
        tags: ["Admin Dashboard"],
        summary: "List recent audit logs (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [
          { name: "limit", in: "query", schema: { type: "integer", default: 25 } },
          { name: "entityType", in: "query", schema: { type: "string", enum: ["ALL", "AUTH", "STUDENT", "COURSE", "ENROLLMENT"] } },
          { name: "search", in: "query", schema: { type: "string" } },
        ],
        responses: { "200": { description: "Recent audit logs" } },
      },
    },
    "/api/students": {
      get: {
        tags: ["Students"],
        summary: "List students with search, filters, and pagination (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "status", in: "query", schema: { type: "string", enum: ["ALL", "ACTIVE", "INACTIVE", "GRADUATED"] } },
          { name: "department", in: "query", schema: { type: "string" } },
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", default: 8 } },
        ],
        responses: { "200": { description: "Paginated student list" } },
      },
      post: {
        tags: ["Students"],
        summary: "Create a new student and linked user account (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/StudentInput" } },
          },
        },
        responses: {
          "201": { description: "Student created" },
          "400": { description: "Validation error" },
          "409": { description: "Email already exists" },
        },
      },
    },
    "/api/students/{id}": {
      get: {
        tags: ["Students"],
        summary: "Get student details and enrolled courses (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Student detail" }, "404": { description: "Not found" } },
      },
      patch: {
        tags: ["Students"],
        summary: "Update student details (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/StudentInput" } },
          },
        },
        responses: { "200": { description: "Student updated" }, "404": { description: "Not found" } },
      },
      delete: {
        tags: ["Students"],
        summary: "Delete student and linked user account (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Student deleted" }, "404": { description: "Not found" } },
      },
    },
    "/api/courses": {
      get: {
        tags: ["Courses"],
        summary: "List courses with search, filters, pagination, and enrolled counts",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "department", in: "query", schema: { type: "string" } },
          { name: "status", in: "query", schema: { type: "string", enum: ["ALL", "OPEN", "FULL", "DRAFT", "ARCHIVED"] } },
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", default: 50 } },
        ],
        responses: { "200": { description: "Paginated course list" } },
      },
      post: {
        tags: ["Courses"],
        summary: "Create a new course (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/CourseInput" } },
          },
        },
        responses: { "201": { description: "Course created" }, "409": { description: "Duplicate code" } },
      },
    },
    "/api/courses/{id}": {
      get: {
        tags: ["Courses"],
        summary: "Get course details and enrolled student roster (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Course detail" }, "404": { description: "Not found" } },
      },
      patch: {
        tags: ["Courses"],
        summary: "Update course details (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/CourseInput" } },
          },
        },
        responses: { "200": { description: "Course updated" }, "404": { description: "Not found" } },
      },
      delete: {
        tags: ["Courses"],
        summary: "Delete course (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Course deleted" }, "404": { description: "Not found" } },
      },
    },
    "/api/enrollments": {
      get: {
        tags: ["Enrollments"],
        summary: "List enrollments with search, filters, and pagination (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "courseId", in: "query", schema: { type: "string" } },
          { name: "status", in: "query", schema: { type: "string", enum: ["ALL", "ENROLLED", "COMPLETED", "DROPPED"] } },
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", default: 10 } },
        ],
        responses: { "200": { description: "Paginated enrollment list" } },
      },
      post: {
        tags: ["Enrollments"],
        summary: "Enroll a student in a course (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/EnrollmentInput" } },
          },
        },
        responses: {
          "201": { description: "Enrolled" },
          "400": { description: "Course full or not open" },
          "409": { description: "Already enrolled" },
        },
      },
    },
    "/api/enrollments/{id}": {
      patch: {
        tags: ["Enrollments"],
        summary: "Update enrollment status, grade, or progress (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Enrollment updated" } },
      },
      delete: {
        tags: ["Enrollments"],
        summary: "Unenroll a student from a course (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Enrollment deleted" } },
      },
    },
    "/api/student/me": {
      get: {
        tags: ["Student Portal"],
        summary: "Get logged-in student's profile (Student role only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { "200": { description: "Student profile" }, "403": { description: "Forbidden" } },
      },
      patch: {
        tags: ["Student Portal"],
        summary: "Update logged-in student's personal contact fields (Student role only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/SelfProfileUpdate" } },
          },
        },
        responses: { "200": { description: "Profile updated" } },
      },
    },
    "/api/student/courses": {
      get: {
        tags: ["Student Portal"],
        summary: "Get logged-in student's enrolled courses (Student role only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { "200": { description: "Student enrolled courses" } },
      },
    },
    "/api/student/enroll": {
      post: {
        tags: ["Student Portal"],
        summary: "Self-enroll into an open course with available seats (Student role only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["courseId"],
                properties: { courseId: { type: "string" } },
              },
            },
          },
        },
        responses: {
          "201": { description: "Enrolled in course" },
          "409": { description: "Already enrolled, course unavailable, or course full" },
        },
      },
    },
    "/api/student/enroll/{id}": {
      delete: {
        tags: ["Student Portal"],
        summary: "Drop an active enrollment owned by the logged-in student (Student role only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          "200": { description: "Enrollment dropped and course seat freed" },
          "404": { description: "Enrollment not found" },
        },
      },
    },
    "/api/announcements": {
      get: {
        tags: ["Announcements"],
        summary: "List campus notices (students only receive ALL or their own faculty)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [
          { name: "category", in: "query", schema: { type: "string" } },
          { name: "pinned", in: "query", schema: { type: "boolean" } },
          { name: "limit", in: "query", schema: { type: "integer" } },
        ],
        responses: { "200": { description: "Announcements list" } },
      },
      post: {
        tags: ["Announcements"],
        summary: "Publish a campus or faculty notice (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/AnnouncementInput" } },
          },
        },
        responses: { "201": { description: "Announcement published" } },
      },
    },
    "/api/announcements/{id}": {
      patch: {
        tags: ["Announcements"],
        summary: "Update or pin/unpin an announcement (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Announcement updated" } },
      },
      delete: {
        tags: ["Announcements"],
        summary: "Delete an announcement (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Announcement deleted" } },
      },
    },
    "/api/attendance": {
      get: {
        tags: ["Attendance"],
        summary: "Query attendance records (Admin: all/filtered; Student: own records only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        parameters: [
          { name: "courseId", in: "query", schema: { type: "string" } },
          { name: "date", in: "query", schema: { type: "string", example: "2026-10-14" } },
          { name: "studentId", in: "query", schema: { type: "string" } },
        ],
        responses: { "200": { description: "Attendance records" } },
      },
      post: {
        tags: ["Attendance"],
        summary: "Batch record course session attendance and recalculate student attendanceRate (Admin only)",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/BatchAttendanceInput" } },
          },
        },
        responses: { "200": { description: "Attendance saved and student rates updated" } },
      },
    },
  },
};
