import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ApiError, handleApiError } from "@/lib/api-error";
import { recordAuditLog } from "@/lib/audit";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function DELETE(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireAuth(req, ["STUDENT"]);
    if (!auth.studentId) {
      throw new ApiError(404, "Student profile not linked.", "NOT_FOUND");
    }

    const { id } = await context.params;

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.enrollment.findFirst({
        where: { id, studentId: auth.studentId },
        include: {
          course: { select: { id: true, code: true, status: true } },
          student: { select: { firstName: true, lastName: true } },
        },
      });

      if (!existing) {
        throw new ApiError(404, "Enrollment not found.", "NOT_FOUND");
      }
      if (existing.status !== "ENROLLED") {
        throw new ApiError(
          409,
          "Only active enrollments can be dropped.",
          "INVALID_STATUS"
        );
      }

      const updated = await tx.enrollment.update({
        where: { id },
        data: { status: "DROPPED" },
      });

      if (existing.course.status === "FULL") {
        await tx.course.update({
          where: { id: existing.courseId },
          data: { status: "OPEN" },
        });
      }

      return {
        updated,
        courseCode: existing.course.code,
        studentName: `${existing.student.firstName} ${existing.student.lastName}`,
      };
    });

    await recordAuditLog({
      actorId: auth.sub,
      actorEmail: auth.email,
      action: "SELF_DROP",
      entityType: "ENROLLMENT",
      entityId: id,
      summary: `${result.studentName} dropped ${result.courseCode}`,
    });

    return NextResponse.json({ dropped: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
