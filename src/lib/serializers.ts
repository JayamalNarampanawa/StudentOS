import { Course, Enrollment, Student } from "@prisma/client";

export function serializeStudent(
  s: Student & {
    user?: { email: string };
    enrollments?: Array<Enrollment & { course?: Course }>;
  }
) {
  return {
    id: s.id,
    studentCode: s.studentCode,
    firstName: s.firstName,
    lastName: s.lastName,
    email: s.user?.email ?? "",
    phone: s.phone,
    department: s.department,
    cohort: s.cohort,
    gpa: s.gpa,
    attendanceRate: s.attendanceRate,
    status: s.status,
    address: s.address,
    emergencyContact: s.emergencyContact,
    enrolledAt: s.enrolledAt.toISOString().slice(0, 10),
    ...(s.enrollments
      ? {
          enrollments: s.enrollments.map((e) => ({
            id: e.id,
            studentId: e.studentId,
            courseId: e.courseId,
            enrolledAt: e.enrolledAt.toISOString().slice(0, 10),
            status: e.status,
            grade: e.grade ?? undefined,
            progress: e.progress,
            ...(e.course
              ? {
                  course: {
                    id: e.course.id,
                    code: e.course.code,
                    title: e.course.title,
                    department: e.course.department,
                    instructor: e.course.instructor,
                    credits: e.course.credits,
                    capacity: e.course.capacity,
                    schedule: e.course.schedule,
                    semester: e.course.semester,
                    status: e.course.status,
                    description: e.course.description,
                  },
                }
              : {}),
          })),
        }
      : {}),
  };
}

type CourseEnrollmentItem =
  | { id: string }
  | (Enrollment & { student?: Student & { user?: { email: string } } });

function isFullEnrollment(
  item: CourseEnrollmentItem
): item is Enrollment & { student?: Student & { user?: { email: string } } } {
  return "studentId" in item && "enrolledAt" in item;
}

export function serializeCourse(
  c: Course & {
    _count?: { enrollments: number };
    enrollments?: CourseEnrollmentItem[];
  },
  enrolledCountOverride?: number
) {
  const enrolledCount = enrolledCountOverride ?? c._count?.enrollments ?? 0;
  const fullEnrollments = c.enrollments?.filter(isFullEnrollment);
  return {
    id: c.id,
    code: c.code,
    title: c.title,
    department: c.department,
    instructor: c.instructor,
    credits: c.credits,
    capacity: c.capacity,
    schedule: c.schedule,
    semester: c.semester,
    status: c.status,
    description: c.description,
    enrolledCount,
    ...(fullEnrollments && fullEnrollments.length === c.enrollments?.length
      ? {
          enrollments: fullEnrollments.map((e) => ({
            id: e.id,
            studentId: e.studentId,
            courseId: e.courseId,
            enrolledAt: e.enrolledAt.toISOString().slice(0, 10),
            status: e.status,
            grade: e.grade ?? undefined,
            progress: e.progress,
            ...(e.student ? { student: serializeStudent(e.student) } : {}),
          })),
        }
      : {}),
  };
}
