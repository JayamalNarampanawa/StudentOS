export type UserRole = "ADMIN" | "STUDENT";

export type StudentStatus = "ACTIVE" | "INACTIVE" | "GRADUATED";

export type CourseStatus = "OPEN" | "FULL" | "DRAFT" | "ARCHIVED";

export type EnrollmentStatus = "ENROLLED" | "COMPLETED" | "DROPPED";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  studentId?: string;
  title?: string;
}

export interface Student {
  id: string;
  studentCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department: string;
  cohort: string;
  gpa: number;
  attendanceRate: number;
  status: StudentStatus;
  address: string;
  emergencyContact: string;
  enrolledAt: string;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  department: string;
  instructor: string;
  credits: number;
  capacity: number;
  schedule: string;
  semester: string;
  status: CourseStatus;
  description: string;
}

export interface Enrollment {
  id: string;
  studentId: string;
  courseId: string;
  enrolledAt: string;
  status: EnrollmentStatus;
  grade?: string;
  progress: number;
}

export interface ActivityItem {
  id: string;
  action: string;
  subject: string;
  timestamp: string;
  category: "enrollment" | "student" | "course";
}
