import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { ApiError, handleApiError } from "@/lib/api-error";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ["STUDENT"]);

    const student = await prisma.student.findUnique({
      where: { userId: auth.sub },
      include: {
        enrollments: {
          include: { course: true },
          orderBy: { enrolledAt: "desc" },
        },
      },
    });

    if (!student) {
      throw new ApiError(
        404,
        "Student profile not found.",
        "STUDENT_PROFILE_NOT_FOUND"
      );
    }

    return NextResponse.json({
      data: student.enrollments.map((e) => ({
        enrollment: {
          id: e.id,
          studentId: e.studentId,
          courseId: e.courseId,
          enrolledAt: e.enrolledAt.toISOString().slice(0, 10),
          status: e.status,
          grade: e.grade ?? undefined,
          progress: e.progress,
        },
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
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
