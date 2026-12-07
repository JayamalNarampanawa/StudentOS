import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { ApiError, handleApiError, parseJsonBody } from "@/lib/api-error";
import { recordAuditLog } from "@/lib/audit";
import { updateEnrollmentSchema } from "@/lib/validators";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAuth(req, ["ADMIN"]);
    const { id } = await context.params;
    const body = await parseJsonBody(req);
    const input = updateEnrollmentSchema.parse(body);

    const existing = await prisma.enrollment.findUnique({
      where: { id },
      include: { student: true, course: true },
    });
    if (!existing) {
      throw new ApiError(404, "Enrollment not found.", "ENROLLMENT_NOT_FOUND");
    }

    const updated = await prisma.enrollment.update({
      where: { id },
      data: {
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.grade !== undefined ? { grade: input.grade } : {}),
        ...(input.progress !== undefined
          ? { progress: input.progress }
          : input.status === "COMPLETED"
          ? { progress: 100 }
          : {}),
      },
    });

    await recordAuditLog({
      actorId: admin.sub,
      actorEmail: admin.email,
      action: "Updated enrollment",
      entityType: "ENROLLMENT",
      entityId: updated.id,
      summary: `${existing.student.firstName} ${existing.student.lastName} · ${existing.course.code}`,
    });

    return NextResponse.json({
      data: {
        id: updated.id,
        studentId: updated.studentId,
        courseId: updated.courseId,
        enrolledAt: updated.enrolledAt.toISOString().slice(0, 10),
        status: updated.status,
        grade: updated.grade ?? undefined,
        progress: updated.progress,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAuth(req, ["ADMIN"]);
    const { id } = await context.params;

    const existing = await prisma.enrollment.findUnique({
      where: { id },
      include: { student: true, course: true },
    });
    if (!existing) {
      throw new ApiError(404, "Enrollment not found.", "ENROLLMENT_NOT_FOUND");
    }

    await prisma.enrollment.delete({ where: { id } });

    await recordAuditLog({
      actorId: admin.sub,
      actorEmail: admin.email,
      action: "Unenrolled",
      entityType: "ENROLLMENT",
      entityId: existing.id,
      summary: `${existing.student.firstName} ${existing.student.lastName} from ${existing.course.code}`,
    });

    return NextResponse.json({ message: "Enrollment removed successfully." });
  } catch (error) {
    return handleApiError(error);
  }
}
