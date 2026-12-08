# StudentOS — Student Management System

Full-stack Next.js (App Router, TypeScript, Tailwind CSS), Prisma ORM, and PostgreSQL application built for the **YMBA FutureGen Technical Assessment**.

## Features

- **JWT Authentication & Security**:
  - Access (`15m`) and Refresh (`7d`) JWTs signed with HS256 (`jose`), stored in `HttpOnly` cookies and returned as Bearer tokens for API clients.
  - Refresh token rotation with replay/reuse detection and server-side revocation in PostgreSQL (`RefreshToken` table).
  - Password hashing with `bcryptjs` (cost factor 12) plus authenticated password rotation (`POST /api/auth/change-password`).
  - Sliding-window rate limiting on auth endpoints (`429 Too Many Requests`), CSRF same-origin enforcement on cookie mutations, and hardened security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`).
  - Server-enforced Role-Based Access Control (`ADMIN`, `STUDENT`) across Next.js middleware and all API route handlers.
- **Admin Console**:
  - **Overview (`/dashboard`)**: Live KPI statistics, enrollment & completion trend chart, department distribution, academic calendar, pinned campus notices, and recent student records.
  - **Students (`/students`)**: Server-side search, department/status filters, pagination, CSV export, create/edit student modal, delete confirmation, and slide-over enrollment drawer.
  - **Courses (`/courses`)**: Server-side search, department/status filters, seat capacity tracking, create/edit/delete courses, and slide-over student roster enrollment manager.
  - **Enrollments & Grades (`/enrollments`)**: Manage student-course enrollments, update academic progress and letter grades, filter by course/status, and export CSV.
  - **Attendance Roll Call (`/attendance`)**: Course and session date attendance marker (`Present`, `Late`, `Absent`, `Excused`) that transactionally recalculates student attendance rates.
  - **Notices & Announcements (`/announcements`)**: Publish, pin, categorize, and target campus or faculty-specific announcements.
  - **Activity Log (`/audit-logs`)**: Searchable and filterable system audit trail tracked in PostgreSQL (`AuditLog`).
- **Student Portal**:
  - **My Courses, Self-Enrollment & Timetable (`/student`)**: Personal academic standing, department-filtered campus notices, self-service enroll/drop into open courses, Mon–Fri **Weekly Timetable** grid, slide-over syllabus drawer, and printable/CSV **Academic Transcript**.
  - **My Profile (`/student/profile`)**: View institutional records, update personal contact details (`PATCH /api/student/me`), and change password.
- **Interactive API Documentation & CI**:
  - Interactive Swagger UI at `/docs` and OpenAPI 3.0.3 JSON at `/api/docs/openapi.json`.
  - Complete Markdown reference in [`API.md`](./API.md) and Postman collection in [`postman_collection.json`](./postman_collection.json).
  - Automated unit tests (`vitest`) and GitHub Actions CI workflow in [`.github/workflows/ci.yml`](./.github/workflows/ci.yml).

---

## Test Login Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@studentos.edu` | `Admin@123` |
| **Student** | `amara.perera@studentos.edu` | `Student@123` |

*(All seeded student accounts also share the demo password `Student@123`.)*

---

## Quick Start with Docker (Recommended)

Run the full application + PostgreSQL 16 database with one command:

```bash
docker compose up --build
```

This automatically:
1. Starts PostgreSQL 16 and waits for its healthcheck.
2. Builds the Next.js production container (`Dockerfile`).
3. Applies Prisma migrations (`npx prisma migrate deploy`) and seeds the Admin, 12 students, 8 courses, and enrollments (`npx prisma db seed`).
4. Launches the app at **[http://localhost:3000](http://localhost:3000)** (and Swagger UI at **[http://localhost:3000/docs](http://localhost:3000/docs)**).

---

## Local Development Setup (PostgreSQL / Neon)

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Update `DATABASE_URL`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET` in `.env`.

3. **Run database migrations & seed**
   ```bash
   npx prisma migrate deploy
   npx prisma db seed
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

5. **Run tests, lint, typecheck, and production build**
   ```bash
   npm test
   npm run lint
   npx tsc --noEmit
   npm run build
   ```

---

## Environment Variables

| Variable | Description | Example |
| :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/studentos?schema=public` |
| `JWT_ACCESS_SECRET` | Secret key for signing 15m access JWTs | `32+ char random string` |
| `JWT_REFRESH_SECRET` | Secret key for signing 7d refresh JWTs | `32+ char random string` |
| `JWT_ACCESS_EXPIRES_IN` | Access token TTL | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL | `7d` |
| `NEXT_PUBLIC_APP_NAME` | Application title | `StudentOS` |
| `NEXT_PUBLIC_API_URL` | Public API base URL | `http://localhost:3000/api` |

---

## Deploying to Vercel + Neon

1. Push your repository to GitHub (`main` branch).
2. Import the repository into **Vercel**.
3. Set the Environment Variables in Vercel Project Settings (`DATABASE_URL` from Neon, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRES_IN=15m`, `JWT_REFRESH_EXPIRES_IN=7d`).
4. Vercel's build command runs `prisma generate && next build`.
5. Apply migrations and seed against your Neon `DATABASE_URL` once from your terminal (`npx prisma migrate deploy && npx prisma db seed`).
