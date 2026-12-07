import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { ApiError, handleApiError, parseJsonBody } from "@/lib/api-error";
import { recordAuditLog } from "@/lib/audit";
import { serializeStudent } from "@/lib/serializers";
import { updateStudentSchema } from "@/lib/validators";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(req, ["ADMIN"]);
    const { id } = await context.params;

    const student = await prisma.student.findUnique({
      where: { id },
      include: {
        user: { select: { email: true } },
        enrollments: {
          include: { course: true },
          orderBy: { enrolledAt: "desc" },
        },
      },
    });

    if (!student) {
      throw new ApiError(404, "Student not found.", "STUDENT_NOT_FOUND");
    }

    return NextResponse.json({ data: serializeStudent(student) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAuth(req, ["ADMIN"]);
    const { id } = await context.params;
    const body = await parseJsonBody(req);
    const input = updateStudentSchema.parse(body);

    const existing = await prisma.student.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!existing) {
      throw new ApiError(404, "Student not found.", "STUDENT_NOT_FOUND");
    }

    const nextFirstName = input.firstName ?? existing.firstName;
    const nextLastName = input.lastName ?? existing.lastName;
    const nextDepartment = input.department ?? existing.department;
    const nextCohort = input.cohort ?? existing.cohort;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: existing.userId },
        data: {
          ...(input.email ? { email: input.email } : {}),
          name: `${nextFirstName} ${nextLastName}`,
          title: `${nextDepartment} · ${nextCohort}`,
        },
      });

      return tx.student.update({
        where: { id },
        data: {
          ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
          ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
          ...(input.phone !== undefined ? { phone: input.phone } : {}),
          ...(input.department !== undefined ? { department: input.department } : {}),
          ...(input.cohort !== undefined ? { cohort: input.cohort } : {}),
          ...(input.gpa !== undefined ? { gpa: input.gpa } : {}),
          ...(input.attendanceRate !== undefined
            ? { attendanceRate: input.attendanceRate }
            : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
          ...(input.address !== undefined ? { address: input.address } : {}),
          ...(input.emergencyContact !== undefined
            ? { emergencyContact: input.emergencyContact }
            : {}),
        },
        include: {
          user: { select: { email: true } },
          enrollments: { include: { course: true } },
        },
      });
    });

    await recordAuditLog({
      actorId: admin.sub,
      actorEmail: admin.email,
      action: "Updated student",
      entityType: "STUDENT",
      entityId: updated.id,
      summary: `${updated.firstName} ${updated.lastName} (${updated.studentCode})`,
    });

    return NextResponse.json({ data: serializeStudent(updated) });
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

    const existing = await prisma.student.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new ApiError(404, "Student not found.", "STUDENT_NOT_FOUND");
    }

    // Deleting User cascades to Student and Enrollments
    await prisma.user.delete({
      where: { id: existing.userId },
    });

    await recordAuditLog({
      actorId: admin.sub,
      actorEmail: admin.email,
      action: "Removed student",
      entityType: "STUDENT",
      entityId: existing.id,
      summary: `${existing.firstName} ${existing.lastName} (${existing.studentCode})`,
    });

    return NextResponse.json({ message: "Student deleted successfully." });
  } catch (error) {
    return handleApiError(error);
  }
}
