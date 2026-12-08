import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ApiError, handleApiError, parseJsonBody } from "@/lib/api-error";
import { studentSelfEnrollSchema } from "@/lib/validators";
import { recordAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ["STUDENT"]);
    if (!auth.studentId) {
      throw new ApiError(404, "Student profile not linked.", "NOT_FOUND");
    }

    const raw = await parseJsonBody(req);
    const { courseId } = studentSelfEnrollSchema.parse(raw);
    const studentId = auth.studentId;

    const { enrollment, courseCode, studentName } = await prisma.$transaction(
      async (tx) => {
        const [student, course, existing] = await Promise.all([
          tx.student.findUnique({ where: { id: studentId } }),
          tx.course.findUnique({ where: { id: courseId } }),
          tx.enrollment.findUnique({
            where: {
              studentId_courseId: { studentId, courseId },
            },
          }),
        ]);

        if (!student) {
          throw new ApiError(404, "Student profile not found.", "NOT_FOUND");
        }
        if (student.status !== "ACTIVE") {
          throw new ApiError(
            403,
            "Only active students can self-enroll in courses.",
            "FORBIDDEN"
          );
        }
        if (!course) {
          throw new ApiError(404, "Course not found.", "NOT_FOUND");
        }
        if (course.status !== "OPEN") {
          throw new ApiError(
            409,
            "Course is not open for self-enrollment.",
            "COURSE_UNAVAILABLE"
          );
        }

        if (existing && existing.status !== "DROPPED") {
          throw new ApiError(
            409,
            "You are already enrolled in or have completed this course.",
            "DUPLICATE_ENROLLMENT"
          );
        }

        const activeCount = await tx.enrollment.count({
          where: { courseId, status: "ENROLLED" },
        });
        if (activeCount >= course.capacity) {
          throw new ApiError(
            409,
            "This course has reached capacity.",
            "COURSE_FULL"
          );
        }

        const enrollmentRecord = existing
          ? await tx.enrollment.update({
              where: { id: existing.id },
              data: {
                status: "ENROLLED",
                enrolledAt: new Date(),
                progress: 0,
                grade: null,
              },
              include: { course: true },
            })
          : await tx.enrollment.create({
              data: {
                studentId,
                courseId,
                status: "ENROLLED",
                progress: 0,
              },
              include: { course: true },
            });

        if (activeCount + 1 >= course.capacity) {
          await tx.course.update({
            where: { id: courseId },
            data: { status: "FULL" },
          });
        }

        return {
          enrollment: enrollmentRecord,
          courseCode: course.code,
          studentName: `${student.firstName} ${student.lastName}`,
        };
      }
    );

    await recordAuditLog({
      actorId: auth.sub,
      actorEmail: auth.email,
      action: "SELF_ENROLL",
      entityType: "ENROLLMENT",
      entityId: enrollment.id,
      summary: `${studentName} self-enrolled in ${courseCode}`,
    });

    return NextResponse.json({ enrollment }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
