import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { ApiError, handleApiError } from "@/lib/api-error";
import { recordAuditLog } from "@/lib/audit";
import { createEnrollmentSchema } from "@/lib/validators";

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req, ["ADMIN"]);
    const enrollments = await prisma.enrollment.findMany({
      include: {
        student: { include: { user: { select: { email: true } } } },
        course: true,
      },
      orderBy: { enrolledAt: "desc" },
    });

    return NextResponse.json({
      data: enrollments.map((e) => ({
        id: e.id,
        studentId: e.studentId,
        courseId: e.courseId,
        enrolledAt: e.enrolledAt.toISOString().slice(0, 10),
        status: e.status,
        grade: e.grade ?? undefined,
        progress: e.progress,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAuth(req, ["ADMIN"]);
    const body = await req.json();
    const { studentId, courseId } = createEnrollmentSchema.parse(body);

    const [student, course] = await Promise.all([
      prisma.student.findUnique({ where: { id: studentId } }),
      prisma.course.findUnique({ where: { id: courseId } }),
    ]);

    if (!student) {
      throw new ApiError(404, "Student not found.", "STUDENT_NOT_FOUND");
    }
    if (!course) {
      throw new ApiError(404, "Course not found.", "COURSE_NOT_FOUND");
    }
    if (course.status === "DRAFT" || course.status === "ARCHIVED") {
      throw new ApiError(
        400,
        "Cannot enroll students into a draft or archived course.",
        "COURSE_NOT_OPEN"
      );
    }

    const existing = await prisma.enrollment.findUnique({
      where: {
        studentId_courseId: { studentId, courseId },
      },
    });

    if (existing && existing.status !== "DROPPED") {
      throw new ApiError(
        409,
        "Student is already enrolled in this course.",
        "ALREADY_ENROLLED"
      );
    }

    const activeCount = await prisma.enrollment.count({
      where: { courseId, status: "ENROLLED" },
    });

    if (activeCount >= course.capacity) {
      throw new ApiError(
        400,
        "Course has reached maximum seat capacity.",
        "COURSE_FULL"
      );
    }

    const enrollment = existing
      ? await prisma.enrollment.update({
          where: { id: existing.id },
          data: { status: "ENROLLED", enrolledAt: new Date(), progress: 0 },
        })
      : await prisma.enrollment.create({
          data: {
            studentId,
            courseId,
            status: "ENROLLED",
            progress: 0,
          },
        });

    await recordAuditLog({
      actorId: admin.sub,
      actorEmail: admin.email,
      action: "Enrolled",
      entityType: "ENROLLMENT",
      entityId: enrollment.id,
      summary: `${student.firstName} ${student.lastName} in ${course.code}`,
    });

    return NextResponse.json(
      {
        data: {
          id: enrollment.id,
          studentId: enrollment.studentId,
          courseId: enrollment.courseId,
          enrolledAt: enrollment.enrolledAt.toISOString().slice(0, 10),
          status: enrollment.status,
          grade: enrollment.grade ?? undefined,
          progress: enrollment.progress,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
