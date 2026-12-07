import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  issueSessionTokens,
  setAuthCookies,
  verifyPassword,
} from "@/lib/auth";
import { ApiError, handleApiError, parseJsonBody } from "@/lib/api-error";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { recordAuditLog } from "@/lib/audit";
import { loginSchema } from "@/lib/validators";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`login:${ip}`, 15, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many login attempts. Please try again shortly.",
          },
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const body = await parseJsonBody(req);
    const { email, password } = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { student: { select: { id: true } } },
    });

    if (!user) {
      throw new ApiError(
        401,
        "Invalid email or password.",
        "INVALID_CREDENTIALS"
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      throw new ApiError(
        401,
        "Invalid email or password.",
        "INVALID_CREDENTIALS"
      );
    }

    // Opportunistically purge expired refresh tokens for this user
    await prisma.refreshToken.deleteMany({
      where: { userId: user.id, expiresAt: { lte: new Date() } },
    });

    const sessionUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      studentId: user.student?.id,
      title: user.title ?? undefined,
    };

    const { accessToken, refreshToken } = await issueSessionTokens(sessionUser);

    await recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      action: "Signed in",
      entityType: "AUTH",
      entityId: user.id,
      summary: `${user.name} (${user.role})`,
    });

    const res = NextResponse.json({
      user: sessionUser,
      accessToken,
      refreshToken,
    });
    setAuthCookies(res, req, accessToken, refreshToken);
    return res;
  } catch (error) {
    return handleApiError(error);
  }
}
