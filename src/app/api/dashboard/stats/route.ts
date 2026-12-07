import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { serializeStudent } from "@/lib/serializers";
import { DEPARTMENTS } from "@/data/seed";

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req, ["ADMIN"]);

    const [students, courses, activeEnrollmentsCount, recentLogs] =
      await Promise.all([
        prisma.student.findMany({
          include: {
            user: { select: { email: true } },
            enrollments: {
              where: { status: "ENROLLED" },
            },
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.course.findMany(),
        prisma.enrollment.count({ where: { status: "ENROLLED" } }),
        prisma.auditLog.findMany({
          orderBy: { createdAt: "desc" },
          take: 10,
        }),
      ]);

    const totalStudents = students.length;
    const activeStudents = students.filter((s) => s.status === "ACTIVE").length;
    const openCourses = courses.filter((c) => c.status === "OPEN").length;
    const totalCourses = courses.length;
    const totalSeats = courses
      .filter((c) => c.status !== "ARCHIVED" && c.status !== "DRAFT")
      .reduce((acc, c) => acc + c.capacity, 0);

    const avgAttendance =
      totalStudents > 0
        ? Math.round(
            students.reduce((acc, s) => acc + s.attendanceRate, 0) /
              totalStudents
          )
        : 0;
    const avgGpa =
      totalStudents > 0
        ? (
            students.reduce((acc, s) => acc + s.gpa, 0) / totalStudents
          ).toFixed(2)
        : "0.00";

    const departmentBreakdown = DEPARTMENTS.map((dept) => {
      const count = students.filter((s) => s.department === dept).length;
      const pct =
        totalStudents > 0 ? Math.round((count / totalStudents) * 100) : 0;
      return { department: dept, count, pct };
    });

    const recentStudents = students.slice(0, 6).map(serializeStudent);

    const activities = recentLogs.map((log) => ({
      id: log.id,
      action: log.action,
      subject: log.summary,
      timestamp: new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(log.createdAt),
      category: log.entityType.toLowerCase(),
    }));

    return NextResponse.json({
      metrics: {
        totalStudents,
        activeStudents,
        openCourses,
        totalCourses,
        totalSeats,
        activeEnrollments: activeEnrollmentsCount,
        avgAttendance,
        avgGpa,
      },
      departmentBreakdown,
      recentStudents,
      activities,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
