import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { ApiError, handleApiError, parseJsonBody } from "@/lib/api-error";
import { recordAuditLog } from "@/lib/audit";
import { serializeStudent } from "@/lib/serializers";
import { updateSelfProfileSchema } from "@/lib/validators";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ["STUDENT"]);

    const student = await prisma.student.findUnique({
      where: { userId: auth.sub },
      include: {
        user: { select: { email: true } },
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

    return NextResponse.json({ data: serializeStudent(student) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ["STUDENT"]);
    const body = await parseJsonBody(req);
    const input = updateSelfProfileSchema.parse(body);

    const existing = await prisma.student.findUnique({
      where: { userId: auth.sub },
    });

    if (!existing) {
      throw new ApiError(
        404,
        "Student profile not found.",
        "STUDENT_PROFILE_NOT_FOUND"
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: auth.sub },
        data: { name: `${input.firstName} ${input.lastName}` },
      });

      return tx.student.update({
        where: { id: existing.id },
        data: {
          firstName: input.firstName,
          lastName: input.lastName,
          phone: input.phone,
          address: input.address,
          emergencyContact: input.emergencyContact,
        },
        include: {
          user: { select: { email: true } },
          enrollments: { include: { course: true } },
        },
      });
    });

    await recordAuditLog({
      actorId: auth.sub,
      actorEmail: auth.email,
      action: "Updated profile",
      entityType: "STUDENT",
      entityId: updated.id,
      summary: `${updated.firstName} ${updated.lastName} (${updated.studentCode})`,
    });

    return NextResponse.json({ data: serializeStudent(updated) });
  } catch (error) {
    return handleApiError(error);
  }
}
