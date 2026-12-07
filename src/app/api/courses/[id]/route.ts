import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { ApiError, handleApiError, parseJsonBody } from "@/lib/api-error";
import { recordAuditLog } from "@/lib/audit";
import { serializeCourse } from "@/lib/serializers";
import { updateCourseSchema } from "@/lib/validators";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(req, ["ADMIN"]);
    const { id } = await context.params;

    const course = await prisma.course.findUnique({
      where: { id },
      include: {
        enrollments: {
          include: {
            student: {
              include: { user: { select: { email: true } } },
            },
          },
          orderBy: { enrolledAt: "desc" },
        },
      },
    });

    if (!course) {
      throw new ApiError(404, "Course not found.", "COURSE_NOT_FOUND");
    }

    const activeCount = course.enrollments.filter(
      (e) => e.status === "ENROLLED"
    ).length;

    return NextResponse.json({
      data: serializeCourse(course, activeCount),
    });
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
    const input = updateCourseSchema.parse(body);

    const updated = await prisma.course.update({
      where: { id },
      data: input,
      include: {
        enrollments: {
          where: { status: "ENROLLED" },
          select: { id: true },
        },
      },
    });

    await recordAuditLog({
      actorId: admin.sub,
      actorEmail: admin.email,
      action: "Updated course",
      entityType: "COURSE",
      entityId: updated.id,
      summary: `${updated.code} ${updated.title}`,
    });

    return NextResponse.json({
      data: serializeCourse(updated, updated.enrollments.length),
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

    const existing = await prisma.course.findUnique({ where: { id } });
    if (!existing) {
      throw new ApiError(404, "Course not found.", "COURSE_NOT_FOUND");
    }

    await prisma.course.delete({ where: { id } });

    await recordAuditLog({
      actorId: admin.sub,
      actorEmail: admin.email,
      action: "Deleted course",
      entityType: "COURSE",
      entityId: existing.id,
      summary: `${existing.code} ${existing.title}`,
    });

    return NextResponse.json({ message: "Course deleted successfully." });
  } catch (error) {
    return handleApiError(error);
  }
}
