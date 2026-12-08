import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ApiError, handleApiError, parseJsonBody } from "@/lib/api-error";
import { batchAttendanceSchema } from "@/lib/validators";
import { recordAuditLog } from "@/lib/audit";
import { Prisma } from "@prisma/client";

function parseUtcDate(dateStr: string): Date {
  const parsed = new Date(`${dateStr}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, "Invalid date value.", "BAD_REQUEST");
  }
  return parsed;
}

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ["ADMIN", "STUDENT"]);
    const { searchParams } = new URL(req.url);

    const courseId = searchParams.get("courseId")?.trim();
    const dateParam = searchParams.get("date")?.trim();
    const studentIdParam = searchParams.get("studentId")?.trim();
    const limitParam = Number(searchParams.get("limit") || "100");
    const limit = Math.min(200, Math.max(1, Number.isFinite(limitParam) ? limitParam : 100));

    const where: Prisma.AttendanceRecordWhereInput = {};

    if (courseId) {
      where.courseId = courseId;
    }

    if (dateParam) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
        throw new ApiError(400, "Date must be in YYYY-MM-DD format.", "BAD_REQUEST");
      }
      where.date = parseUtcDate(dateParam);
    }

    if (auth.role === "STUDENT") {
      if (!auth.studentId) {
        throw new ApiError(404, "Student profile not linked.", "NOT_FOUND");
      }
      where.studentId = auth.studentId;
    } else if (studentIdParam) {
      where.studentId = studentIdParam;
    }

    const records = await prisma.attendanceRecord.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            studentCode: true,
            firstName: true,
            lastName: true,
            department: true,
            attendanceRate: true,
          },
        },
        course: {
          select: {
            id: true,
            code: true,
            title: true,
            department: true,
          },
        },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: limit,
    });

    return NextResponse.json({ records });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ["ADMIN"]);
    const raw = await parseJsonBody(req);
    const data = batchAttendanceSchema.parse(raw);
    const normalizedDate = parseUtcDate(data.date);

    const dedupedByStudent = new Map<
      string,
      { studentId: string; status: "PRESENT" | "ABSENT" | "LATE" | "EXCUSED"; note?: string | null }
    >();
    for (const entry of data.records) {
      dedupedByStudent.set(entry.studentId, entry);
    }
    const entries = Array.from(dedupedByStudent.values());
    const uniqueStudentIds = entries.map((entry) => entry.studentId);

    const result = await prisma.$transaction(
      async (tx) => {
        const course = await tx.course.findUnique({
          where: { id: data.courseId },
          select: { id: true, code: true, title: true },
        });
        if (!course) {
          throw new ApiError(404, "Course not found.", "NOT_FOUND");
        }

        // Replace existing records for this session batch in two round-trips
        await tx.attendanceRecord.deleteMany({
          where: {
            courseId: data.courseId,
            date: normalizedDate,
            studentId: { in: uniqueStudentIds },
          },
        });

        await tx.attendanceRecord.createMany({
          data: entries.map((entry) => ({
            studentId: entry.studentId,
            courseId: data.courseId,
            date: normalizedDate,
            status: entry.status,
            note: entry.note?.trim() || null,
            recordedBy: auth.name,
          })),
        });

        // Recalculate each affected student's cumulative attendanceRate in one query
        const allForStudents = await tx.attendanceRecord.findMany({
          where: { studentId: { in: uniqueStudentIds } },
          select: { studentId: true, status: true },
        });

        const grouped = new Map<string, Array<{ status: string }>>();
        for (const rec of allForStudents) {
          const list = grouped.get(rec.studentId) ?? [];
          list.push({ status: rec.status });
          grouped.set(rec.studentId, list);
        }

        await Promise.all(
          Array.from(grouped.entries()).map(([studentId, recs]) => {
            const score = recs.reduce((sum, r) => {
              if (r.status === "PRESENT" || r.status === "EXCUSED") return sum + 1;
              if (r.status === "LATE") return sum + 0.5;
              return sum;
            }, 0);
            const rate = Math.round((score / recs.length) * 100);
            return tx.student.update({
              where: { id: studentId },
              data: { attendanceRate: rate },
            });
          })
        );

        return {
          course,
          updatedCount: entries.length,
          affectedStudents: uniqueStudentIds.length,
        };
      },
      { maxWait: 10000, timeout: 20000 }
    );

    await recordAuditLog({
      actorId: auth.sub,
      actorEmail: auth.email,
      action: "MARK_ATTENDANCE",
      entityType: "ATTENDANCE",
      entityId: result.course.id,
      summary: `Recorded attendance for ${result.updatedCount} student(s) in ${result.course.code} (${data.date})`,
    });

    return NextResponse.json({
      updatedCount: result.updatedCount,
      affectedStudents: result.affectedStudents,
      courseId: result.course.id,
      date: data.date,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
