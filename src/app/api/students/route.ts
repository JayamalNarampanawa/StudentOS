import { NextRequest, NextResponse } from "next/server";
import { Prisma, StudentStatus, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireAuth } from "@/lib/auth";
import { handleApiError, parseJsonBody } from "@/lib/api-error";
import { recordAuditLog } from "@/lib/audit";
import { serializeStudent } from "@/lib/serializers";
import { createStudentSchema } from "@/lib/validators";

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req, ["ADMIN"]);

    const { searchParams } = req.nextUrl;
    const search = (searchParams.get("search") ?? "").trim();
    const status = searchParams.get("status") ?? "ALL";
    const department = searchParams.get("department") ?? "ALL";
    const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(searchParams.get("limit") ?? "8") || 8)
    );

    const where: Prisma.StudentWhereInput = {};
    if (status !== "ALL" && ["ACTIVE", "INACTIVE", "GRADUATED"].includes(status)) {
      where.status = status as StudentStatus;
    }
    if (department !== "ALL") {
      where.department = department;
    }
    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: "insensitive" } },
        { lastName: { contains: search, mode: "insensitive" } },
        { studentCode: { contains: search, mode: "insensitive" } },
        { user: { email: { contains: search, mode: "insensitive" } } },
      ];
    }

    const [total, rows] = await Promise.all([
      prisma.student.count({ where }),
      prisma.student.findMany({
        where,
        include: {
          user: { select: { email: true } },
          enrollments: {
            include: { course: true },
            orderBy: { enrolledAt: "desc" },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      data: rows.map(serializeStudent),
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
    const input = createStudentSchema.parse(body);

    const passwordHash = await hashPassword(input.password ?? "Student@123");
    const fullName = `${input.firstName} ${input.lastName}`;

    // Generate next unique student code safely
    const existingCount = await prisma.student.count();
    let seq = existingCount + 1;
    let studentCode = `STU-2026-${String(seq).padStart(3, "0")}`;
    while (await prisma.student.findUnique({ where: { studentCode } })) {
      seq += 1;
      studentCode = `STU-2026-${String(seq).padStart(3, "0")}`;
    }

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: input.email,
          passwordHash,
          name: fullName,
          role: UserRole.STUDENT,
          title: `${input.department} · ${input.cohort}`,
        },
      });

      return tx.student.create({
        data: {
          userId: user.id,
          studentCode,
          firstName: input.firstName,
          lastName: input.lastName,
          phone: input.phone,
          department: input.department,
          cohort: input.cohort,
          gpa: input.gpa,
          attendanceRate: input.attendanceRate,
          status: input.status,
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
      actorId: admin.sub,
      actorEmail: admin.email,
      action: "Added student",
      entityType: "STUDENT",
      entityId: created.id,
      summary: `${fullName} (${created.studentCode})`,
    });

    return NextResponse.json({ data: serializeStudent(created) }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
