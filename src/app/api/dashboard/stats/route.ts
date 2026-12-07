import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { serializeStudent } from "@/lib/serializers";
import { DEPARTMENTS } from "@/data/seed";

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req, ["ADMIN"]);

    const [
      totalStudents,
      activeStudents,
      studentStats,
      departmentGroups,
      openCourses,
      totalCourses,
      seatStats,
      activeEnrollmentsCount,
      recentStudentRows,
      recentLogs,
    ] = await Promise.all([
      prisma.student.count(),
      prisma.student.count({ where: { status: "ACTIVE" } }),
      prisma.student.aggregate({
        _avg: { gpa: true, attendanceRate: true },
      }),
      prisma.student.groupBy({
        by: ["department"],
        _count: { _all: true },
      }),
      prisma.course.count({ where: { status: "OPEN" } }),
      prisma.course.count(),
      prisma.course.aggregate({
        where: { status: { notIn: ["ARCHIVED", "DRAFT"] } },
        _sum: { capacity: true },
      }),
      prisma.enrollment.count({ where: { status: "ENROLLED" } }),
      prisma.student.findMany({
        take: 6,
        include: {
          user: { select: { email: true } },
          enrollments: {
            where: { status: "ENROLLED" },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

    const totalSeats = seatStats._sum.capacity ?? 0;
    const avgAttendance = Math.round(studentStats._avg.attendanceRate ?? 0);
    const avgGpa = (studentStats._avg.gpa ?? 0).toFixed(2);

    const deptCountMap = new Map(
      departmentGroups.map((g) => [g.department, g._count._all])
    );

    const departmentBreakdown = DEPARTMENTS.map((dept) => {
      const count = deptCountMap.get(dept) ?? 0;
      const pct =
        totalStudents > 0 ? Math.round((count / totalStudents) * 100) : 0;
      return { department: dept, count, pct };
    });

    const recentStudents = recentStudentRows.map(serializeStudent);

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
