import { NextRequest, NextResponse } from "next/server";
import { EnrollmentStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { ApiError, handleApiError, parseJsonBody } from "@/lib/api-error";
import { recordAuditLog } from "@/lib/audit";
import { createEnrollmentSchema } from "@/lib/validators";

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req, ["ADMIN"]);

    const { searchParams } = req.nextUrl;
    const search = (searchParams.get("search") ?? "").trim();
    const status = searchParams.get("status") ?? "ALL";
    const courseId = searchParams.get("courseId") ?? "ALL";
    const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(searchParams.get("limit") ?? "10") || 10)
    );

    const where: Prisma.EnrollmentWhereInput = {};
    if (
      status !== "ALL" &&
      ["ENROLLED", "COMPLETED", "DROPPED"].includes(status)
    ) {
      where.status = status as EnrollmentStatus;
    }
    if (courseId !== "ALL") {
      where.courseId = courseId;
    }
    if (search) {
      where.OR = [
        { student: { firstName: { contains: search, mode: "insensitive" } } },
        { student: { lastName: { contains: search, mode: "insensitive" } } },
        { student: { studentCode: { contains: search, mode: "insensitive" } } },
        { course: { code: { contains: search, mode: "insensitive" } } },
        { course: { title: { contains: search, mode: "insensitive" } } },
      ];
    }

    const [total, enrollments] = await Promise.all([
      prisma.enrollment.count({ where }),
      prisma.enrollment.findMany({
        where,
        include: {
          student: { include: { user: { select: { email: true } } } },
          course: true,
        },
        orderBy: { enrolledAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      data: enrollments.map((e) => ({
        id: e.id,
        studentId: e.studentId,
        courseId: e.courseId,
        enrolledAt: e.enrolledAt.toISOString().slice(0, 10),
        status: e.status,
        grade: e.grade ?? undefined,
        progress: e.progress,
        student: {
          id: e.student.id,
          studentCode: e.student.studentCode,
          firstName: e.student.firstName,
          lastName: e.student.lastName,
          email: e.student.user.email,
          department: e.student.department,
          cohort: e.student.cohort,
          status: e.student.status,
        },
        course: {
          id: e.course.id,
          code: e.course.code,
          title: e.course.title,
          department: e.course.department,
          instructor: e.course.instructor,
          credits: e.course.credits,
          semester: e.course.semester,
        },
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAuth(req, ["ADMIN"]);
    const body = await parseJsonBody(req);
    const { studentId, courseId } = createEnrollmentSchema.parse(body);

    const result = await prisma.$transaction(async (tx) => {
      const [student, course] = await Promise.all([
        tx.student.findUnique({ where: { id: studentId } }),
        tx.course.findUnique({ where: { id: courseId } }),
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

      const existing = await tx.enrollment.findUnique({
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

      const activeCount = await tx.enrollment.count({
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
        ? await tx.enrollment.update({
            where: { id: existing.id },
            data: { status: "ENROLLED", enrolledAt: new Date(), progress: 0 },
          })
        : await tx.enrollment.create({
            data: {
              studentId,
              courseId,
              status: "ENROLLED",
              progress: 0,
            },
          });

      return { enrollment, student, course };
    });

    await recordAuditLog({
      actorId: admin.sub,
      actorEmail: admin.email,
      action: "Enrolled",
      entityType: "ENROLLMENT",
      entityId: result.enrollment.id,
      summary: `${result.student.firstName} ${result.student.lastName} in ${result.course.code}`,
    });

    return NextResponse.json(
      {
        data: {
          id: result.enrollment.id,
          studentId: result.enrollment.studentId,
          courseId: result.enrollment.courseId,
          enrolledAt: result.enrollment.enrolledAt.toISOString().slice(0, 10),
          status: result.enrollment.status,
          grade: result.enrollment.grade ?? undefined,
          progress: result.enrollment.progress,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
