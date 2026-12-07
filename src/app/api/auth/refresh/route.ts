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
import { refreshSchema } from "@/lib/validators";

export async function POST(req: NextRequest) {
  try {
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

    if (
      !stored ||
      stored.revokedAt !== null ||
      stored.expiresAt <= new Date()
    ) {
      const res = NextResponse.json(
        {
          error: {
            code: "REVOKED_REFRESH_TOKEN",
            message: "Session has expired or been revoked.",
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
