import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { ApiError, handleApiError } from "@/lib/api-error";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);

    const user = await prisma.user.findUnique({
      where: { id: auth.sub },
      include: { student: { select: { id: true } } },
    });

    if (!user) {
      throw new ApiError(404, "User not found.", "USER_NOT_FOUND");
    }

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        studentId: user.student?.id,
        title: user.title ?? undefined,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
