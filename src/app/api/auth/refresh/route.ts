import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  clearAuthCookies,
  hashRefreshToken,
  issueSessionTokens,
  setAuthCookies,
} from "@/lib/auth";
import { REFRESH_COOKIE_NAME, verifyRefreshToken } from "@/lib/jwt";
import { ApiError, handleApiError } from "@/lib/api-error";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { recordAuditLog } from "@/lib/audit";
import { refreshSchema } from "@/lib/validators";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`refresh:${ip}`, 30, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many refresh requests. Please sign in again.",
          },
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    let bodyToken: string | undefined;
    try {
      const text = await req.text();
      if (text) {
        const parsed = refreshSchema.parse(JSON.parse(text));
        bodyToken = parsed.refreshToken;
      }
    } catch {
      // Allow cookie-only refresh requests with empty body
    }

    const cookieToken = req.cookies.get(REFRESH_COOKIE_NAME)?.value;
    const rawToken = bodyToken || cookieToken;

    if (!rawToken) {
      throw new ApiError(401, "Refresh token is missing.", "NO_REFRESH_TOKEN");
    }

    const payload = await verifyRefreshToken(rawToken);
    if (!payload) {
      const res = NextResponse.json(
        {
          error: {
            code: "INVALID_REFRESH_TOKEN",
            message: "Refresh token is invalid or expired.",
          },
        },
        { status: 401 }
      );
      clearAuthCookies(res, req);
      return res;
    }

    const tokenHash = hashRefreshToken(rawToken);
    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: { student: { select: { id: true } } },
        },
      },
    });

    if (!stored) {
      const res = NextResponse.json(
        {
          error: {
            code: "REVOKED_REFRESH_TOKEN",
            message: "Session not found or expired.",
          },
        },
        { status: 401 }
      );
      clearAuthCookies(res, req);
      return res;
    }

    // Refresh token reuse detection: if an already-revoked token is replayed, revoke all user sessions
    if (stored.revokedAt !== null) {
      await prisma.refreshToken.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await recordAuditLog({
        actorId: stored.userId,
        actorEmail: stored.user.email,
        action: "Security alert",
        entityType: "AUTH",
        entityId: stored.userId,
        summary: `Revoked active sessions after refresh token reuse (${stored.user.email})`,
      });
      const res = NextResponse.json(
        {
          error: {
            code: "REFRESH_TOKEN_REUSE",
            message: "Session revoked due to token reuse. Please sign in again.",
          },
        },
        { status: 401 }
      );
      clearAuthCookies(res, req);
      return res;
    }

    if (stored.expiresAt <= new Date()) {
      const res = NextResponse.json(
        {
          error: {
            code: "EXPIRED_REFRESH_TOKEN",
            message: "Session has expired. Please sign in again.",
          },
        },
        { status: 401 }
      );
      clearAuthCookies(res, req);
      return res;
    }

    // Rotate refresh token: revoke old token before issuing new pair
    await prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    const sessionUser = {
      id: stored.user.id,
      email: stored.user.email,
      name: stored.user.name,
      role: stored.user.role,
      studentId: stored.user.student?.id,
      title: stored.user.title ?? undefined,
    };

    const { accessToken, refreshToken } = await issueSessionTokens(sessionUser);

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
