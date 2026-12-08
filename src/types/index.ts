export type UserRole = "ADMIN" | "STUDENT";

export type StudentStatus = "ACTIVE" | "INACTIVE" | "GRADUATED";

export type CourseStatus = "OPEN" | "FULL" | "DRAFT" | "ARCHIVED";

export type EnrollmentStatus = "ENROLLED" | "COMPLETED" | "DROPPED";

export type AnnouncementCategory = "GENERAL" | "ACADEMIC" | "EXAM" | "EVENT";

export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  studentId?: string;
  title?: string;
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
  enrolledCount?: number;
  enrollments?: Enrollment[];
}

export interface Enrollment {
  id: string;
  studentId: string;
  courseId: string;
  enrolledAt: string;
  status: EnrollmentStatus;
  grade?: string;
  progress: number;
  course?: Course;
  student?: Student;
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
  enrollments?: Enrollment[];
}

export interface ActivityItem {
  id: string;
  action: string;
  subject: string;
  timestamp: string;
  category: "enrollment" | "student" | "course" | "auth";
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: AnnouncementCategory;
  targetDepartment: string;
  pinned: boolean;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  courseId: string;
  date: string;
  status: AttendanceStatus;
  note?: string | null;
  recordedBy: string;
  createdAt: string;
  updatedAt: string;
  student?: Pick<
    Student,
    "id" | "studentCode" | "firstName" | "lastName" | "department" | "attendanceRate"
  >;
  course?: Pick<Course, "id" | "code" | "title" | "department">;
}
