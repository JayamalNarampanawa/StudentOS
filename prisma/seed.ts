import { PrismaClient, UserRole } from "@prisma/client";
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

  // 5. Seed initial Audit Logs if empty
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

  console.log("Database seeded successfully (admin + 12 students + 8 courses).");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
