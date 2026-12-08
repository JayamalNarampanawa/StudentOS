import { AnnouncementCategory, AttendanceStatus, PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  INITIAL_ACTIVITIES,
  INITIAL_COURSES,
  INITIAL_ENROLLMENTS,
  INITIAL_STUDENTS,
} from "../src/data/seed";

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await bcrypt.hash("Admin@123", 12);
  const studentPasswordHash = await bcrypt.hash("Student@123", 12);

  // 1. Seed Admin account
  const admin = await prisma.user.upsert({
    where: { email: "admin@studentos.edu" },
    update: {
      name: "Dr. Kavinda Silva",
      role: UserRole.ADMIN,
      title: "Academic Registrar",
    },
    create: {
      email: "admin@studentos.edu",
      passwordHash: adminPasswordHash,
      name: "Dr. Kavinda Silva",
      role: UserRole.ADMIN,
      title: "Academic Registrar",
    },
  });

  // 2. Seed Students & linked Student Users
  const studentIdMap = new Map<string, string>();
  for (const s of INITIAL_STUDENTS) {
    const fullName = `${s.firstName} ${s.lastName}`;
    const user = await prisma.user.upsert({
      where: { email: s.email },
      update: {
        name: fullName,
        role: UserRole.STUDENT,
        title: `${s.department} · ${s.cohort}`,
      },
      create: {
        email: s.email,
        passwordHash: studentPasswordHash,
        name: fullName,
        role: UserRole.STUDENT,
        title: `${s.department} · ${s.cohort}`,
      },
    });

    const dbStudent = await prisma.student.upsert({
      where: { studentCode: s.studentCode },
      update: {
        firstName: s.firstName,
        lastName: s.lastName,
        phone: s.phone,
        department: s.department,
        cohort: s.cohort,
        gpa: s.gpa,
        attendanceRate: s.attendanceRate,
        status: s.status,
        address: s.address,
        emergencyContact: s.emergencyContact,
      },
      create: {
        userId: user.id,
        studentCode: s.studentCode,
        firstName: s.firstName,
        lastName: s.lastName,
        phone: s.phone,
        department: s.department,
        cohort: s.cohort,
        gpa: s.gpa,
        attendanceRate: s.attendanceRate,
        status: s.status,
        address: s.address,
        emergencyContact: s.emergencyContact,
        enrolledAt: new Date(s.enrolledAt),
      },
    });

    studentIdMap.set(s.id, dbStudent.id);
  }

  // 3. Seed Courses
  const courseIdMap = new Map<string, string>();
  for (const c of INITIAL_COURSES) {
    const dbCourse = await prisma.course.upsert({
      where: { code: c.code },
      update: {
        title: c.title,
        department: c.department,
        instructor: c.instructor,
        credits: c.credits,
        capacity: c.capacity,
        schedule: c.schedule,
        semester: c.semester,
        status: c.status,
        description: c.description,
      },
      create: {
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
      },
    });
    courseIdMap.set(c.id, dbCourse.id);
  }

  // 4. Seed Enrollments
  for (const enr of INITIAL_ENROLLMENTS) {
    const dbStudentId = studentIdMap.get(enr.studentId);
    const dbCourseId = courseIdMap.get(enr.courseId);
    if (!dbStudentId || !dbCourseId) continue;

    await prisma.enrollment.upsert({
      where: {
        studentId_courseId: {
          studentId: dbStudentId,
          courseId: dbCourseId,
        },
      },
      update: {
        status: enr.status,
        grade: enr.grade ?? null,
        progress: enr.progress,
      },
      create: {
        studentId: dbStudentId,
        courseId: dbCourseId,
        enrolledAt: new Date(enr.enrolledAt),
        status: enr.status,
        grade: enr.grade ?? null,
        progress: enr.progress,
      },
    });
  }

  // 5. Seed initial Announcements if empty
  const existingAnnouncements = await prisma.announcement.count();
  if (existingAnnouncements === 0) {
    await prisma.announcement.createMany({
      data: [
        {
          title: "Fall 2026 Final Examination Schedule Published",
          content:
            "Final examination timetables for all faculties are now confirmed. Please verify your enrolled courses and seat allocations before December 15.",
          category: AnnouncementCategory.EXAM,
          targetDepartment: "ALL",
          pinned: true,
          authorName: admin.name,
        },
        {
          title: "Computer Science Capstone Project Proposals Open",
          content:
            "Final-year Computer Science students should submit their supervisor preference and project abstract via the academic portal by Friday.",
          category: AnnouncementCategory.ACADEMIC,
          targetDepartment: "Computer Science",
          pinned: false,
          authorName: admin.name,
        },
        {
          title: "Annual Research & Innovation Symposium",
          content:
            "Join faculty mentors and industry guests in Auditorium A for student project demos and networking this Thursday at 2:00 PM.",
          category: AnnouncementCategory.EVENT,
          targetDepartment: "ALL",
          pinned: false,
          authorName: admin.name,
        },
        {
          title: "Library Extended Study Hours During Assessment Week",
          content:
            "The main campus library and digital labs will remain open until 10:00 PM daily throughout the end-of-term assessment period.",
          category: AnnouncementCategory.GENERAL,
          targetDepartment: "ALL",
          pinned: false,
          authorName: admin.name,
        },
      ],
    });
  }

  // 6. Seed initial Attendance Records if empty
  const existingAttendance = await prisma.attendanceRecord.count();
  if (existingAttendance === 0) {
    const sampleDate = new Date("2026-12-07T00:00:00.000Z");
    const cs204Id = courseIdMap.get("crs-1");
    const ds305Id = courseIdMap.get("crs-4");
    const stu1 = studentIdMap.get("stu-1");
    const stu2 = studentIdMap.get("stu-2");
    const stu4 = studentIdMap.get("stu-4");
    const stu7 = studentIdMap.get("stu-7");
    const stu10 = studentIdMap.get("stu-10");
    const stu11 = studentIdMap.get("stu-11");

    const seedRecords: Array<{
      studentId: string;
      courseId: string;
      status: AttendanceStatus;
      note?: string;
    }> = [];

    if (cs204Id && stu1 && stu4 && stu10) {
      seedRecords.push(
        { studentId: stu1, courseId: cs204Id, status: AttendanceStatus.PRESENT },
        { studentId: stu4, courseId: cs204Id, status: AttendanceStatus.LATE, note: "Arrived 10m late" },
        { studentId: stu10, courseId: cs204Id, status: AttendanceStatus.PRESENT }
      );
    }
    if (ds305Id && stu1 && stu2 && stu7 && stu11) {
      seedRecords.push(
        { studentId: stu1, courseId: ds305Id, status: AttendanceStatus.PRESENT },
        { studentId: stu2, courseId: ds305Id, status: AttendanceStatus.PRESENT },
        { studentId: stu7, courseId: ds305Id, status: AttendanceStatus.EXCUSED, note: "Medical note" },
        { studentId: stu11, courseId: ds305Id, status: AttendanceStatus.PRESENT }
      );
    }

    if (seedRecords.length > 0) {
      await prisma.attendanceRecord.createMany({
        data: seedRecords.map((r) => ({
          ...r,
          date: sampleDate,
          recordedBy: admin.email,
        })),
        skipDuplicates: true,
      });
    }
  }

  // 7. Seed initial Audit Logs if empty
  const existingLogs = await prisma.auditLog.count();
  if (existingLogs === 0) {
    await prisma.auditLog.createMany({
      data: INITIAL_ACTIVITIES.map((act) => ({
        actorId: admin.id,
        actorEmail: admin.email,
        action: act.action,
        entityType: act.category.toUpperCase(),
        summary: act.subject,
      })),
    });
  }

  console.log("Database seeded successfully (admin + 12 students + 8 courses + announcements + attendance).");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
