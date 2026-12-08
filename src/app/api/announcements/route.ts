import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ApiError, handleApiError, parseJsonBody } from "@/lib/api-error";
import { createAnnouncementSchema } from "@/lib/validators";
import { recordAuditLog } from "@/lib/audit";
import { AnnouncementCategory, Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ["ADMIN", "STUDENT"]);
    const { searchParams } = new URL(req.url);

    const category = searchParams.get("category")?.toUpperCase();
    const pinnedOnly = searchParams.get("pinned") === "true";
    const limitParam = Number(searchParams.get("limit") || "20");
    const limit = Math.min(50, Math.max(1, Number.isFinite(limitParam) ? limitParam : 20));

    const where: Prisma.AnnouncementWhereInput = {};

    if (
      category &&
      ["GENERAL", "ACADEMIC", "EXAM", "EVENT"].includes(category)
    ) {
      where.category = category as AnnouncementCategory;
    }

    if (pinnedOnly) {
      where.pinned = true;
    }

    if (auth.role === "STUDENT") {
      if (!auth.studentId) {
        throw new ApiError(404, "Student profile not linked.", "NOT_FOUND");
      }
      const student = await prisma.student.findUnique({
        where: { id: auth.studentId },
        select: { department: true },
      });
      where.targetDepartment = student?.department
        ? { in: ["ALL", student.department] }
        : "ALL";
    } else {
      const department = searchParams.get("department")?.trim();
      if (department && department !== "ALL") {
        where.targetDepartment = department;
      }
    }

    const [announcements, total] = await Promise.all([
      prisma.announcement.findMany({
        where,
        orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
        take: limit,
      }),
      prisma.announcement.count({ where }),
    ]);

    return NextResponse.json({ announcements, total });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ["ADMIN"]);
    const raw = await parseJsonBody(req);
    const data = createAnnouncementSchema.parse(raw);

    const announcement = await prisma.announcement.create({
      data: {
        title: data.title,
        content: data.content,
        category: data.category,
        targetDepartment: data.targetDepartment,
        pinned: data.pinned,
        authorName: auth.name,
      },
    });

    await recordAuditLog({
      actorId: auth.sub,
      actorEmail: auth.email,
      action: "CREATE_ANNOUNCEMENT",
      entityType: "ANNOUNCEMENT",
      entityId: announcement.id,
      summary: `Published ${announcement.category.toLowerCase()} notice: ${announcement.title}`,
    });

    return NextResponse.json({ announcement }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
