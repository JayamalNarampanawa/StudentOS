import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  issueSessionTokens,
  requireAuth,
  setAuthCookies,
  verifyPassword,
} from "@/lib/auth";
import { ApiError, handleApiError, parseJsonBody } from "@/lib/api-error";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { recordAuditLog } from "@/lib/audit";
import { changePasswordSchema } from "@/lib/validators";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    const ip = getClientIp(req);
    const rate = checkRateLimit(`chpwd:${auth.sub}:${ip}`, 10, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many password change attempts. Please try again later.",
          },
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const body = await parseJsonBody(req);
    const input = changePasswordSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { id: auth.sub },
      include: { student: { select: { id: true } } },
    });

    if (!user) {
      throw new ApiError(404, "User account not found.", "USER_NOT_FOUND");
    }

    const valid = await verifyPassword(input.currentPassword, user.passwordHash);
    if (!valid) {
      throw new ApiError(
        400,
        "Current password is incorrect.",
        "INVALID_CURRENT_PASSWORD"
      );
    }

    const newHash = await hashPassword(input.newPassword);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash },
      }),
      prisma.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    const { accessToken, refreshToken } = await issueSessionTokens({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      studentId: user.student?.id,
    });

    await recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      action: "Changed password",
      entityType: "AUTH",
      entityId: user.id,
      summary: `${user.name} rotated account password`,
    });

    const res = NextResponse.json({
      message: "Password updated successfully.",
    });
    setAuthCookies(res, req, accessToken, refreshToken);
    return res;
  } catch (error) {
    return handleApiError(error);
  }
}
