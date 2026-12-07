import { NextRequest, NextResponse } from "next/server";
import { CourseStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { handleApiError, parseJsonBody } from "@/lib/api-error";
import { recordAuditLog } from "@/lib/audit";
import { serializeCourse } from "@/lib/serializers";
import { createCourseSchema } from "@/lib/validators";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ["ADMIN", "STUDENT"]);

    const { searchParams } = req.nextUrl;
    const search = (searchParams.get("search") ?? "").trim();
    const department = searchParams.get("department") ?? "ALL";
    const status = searchParams.get("status") ?? "ALL";
    const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(searchParams.get("limit") ?? "50") || 50)
    );

    const where: Prisma.CourseWhereInput = {};
    if (department !== "ALL") {
      where.department = department;
    }

    // Students may only view OPEN/FULL public catalog courses, never DRAFT or ARCHIVED
    if (auth.role === "STUDENT") {
      where.status = "OPEN";
    } else if (
      status !== "ALL" &&
      ["OPEN", "FULL", "DRAFT", "ARCHIVED"].includes(status) &&
      status !== "FULL"
    ) {
      where.status = status as CourseStatus;
    }

    if (search) {
      where.OR = [
        { code: { contains: search, mode: "insensitive" } },
        { title: { contains: search, mode: "insensitive" } },
        { instructor: { contains: search, mode: "insensitive" } },
      ];
    }

    const courses = await prisma.course.findMany({
      where,
      include: {
        enrollments: {
          where: { status: "ENROLLED" },
          select: { id: true },
        },
      },
      orderBy: { code: "asc" },
    });

    const normalized = courses
      .map((c) => {
        const activeCount = c.enrollments.length;
        const effectiveStatus: CourseStatus =
          c.status === "OPEN" && activeCount >= c.capacity ? "FULL" : c.status;
        return {
          ...serializeCourse(c, activeCount),
          status: effectiveStatus,
        };
      })
      .filter((c) => status === "ALL" || c.status === status);

    const total = normalized.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const paginated = normalized.slice(start, start + limit);

    return NextResponse.json({
      data: paginated,
      pagination: { page, limit, total, totalPages },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAuth(req, ["ADMIN"]);
    const body = await parseJsonBody(req);
    const input = createCourseSchema.parse(body);

    const created = await prisma.course.create({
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
      action: "Created course",
      entityType: "COURSE",
      entityId: created.id,
      summary: `${created.code} ${created.title}`,
    });

    return NextResponse.json(
      { data: serializeCourse(created, created.enrollments.length) },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
