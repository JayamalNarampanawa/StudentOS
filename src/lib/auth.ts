import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  ACCESS_COOKIE_NAME,
  AccessTokenPayload,
  AppRole,
  REFRESH_COOKIE_NAME,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
} from "@/lib/jwt";
import { ApiError } from "@/lib/api-error";

const SAFE_HTTP_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export function hashRefreshToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function isHttpsRequest(req: NextRequest): boolean {
  const forwardedProto = req.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    return forwardedProto.split(",")[0].trim() === "https";
  }
  return req.nextUrl.protocol === "https:";
}

export function setAuthCookies(
  res: NextResponse,
  req: NextRequest,
  accessToken: string,
  refreshToken: string
) {
  const secure = isHttpsRequest(req);
  res.cookies.set(ACCESS_COOKIE_NAME, accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 60 * 15,
  });
  res.cookies.set(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearAuthCookies(res: NextResponse, req: NextRequest) {
  const secure = isHttpsRequest(req);
  res.cookies.set(ACCESS_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 0,
  });
  res.cookies.set(REFRESH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 0,
  });
}

export async function issueSessionTokens(user: {
  id: string;
  email: string;
  name: string;
  role: AppRole;
  studentId?: string;
}) {
  const jti = crypto.randomUUID();
  const [accessToken, refreshToken] = await Promise.all([
    signAccessToken({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      studentId: user.studentId,
    }),
    signRefreshToken(user.id, jti),
  ]);

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await prisma.refreshToken.create({
    data: {
      tokenHash: hashRefreshToken(refreshToken),
      userId: user.id,
      expiresAt,
    },
  });

  return { accessToken, refreshToken };
}

export function extractBearerOrCookieToken(req: NextRequest): {
  token: string | null;
  viaCookie: boolean;
} {
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, viaCookie: false };
  }
  const cookieToken = req.cookies.get(ACCESS_COOKIE_NAME)?.value ?? null;
  return { token: cookieToken, viaCookie: Boolean(cookieToken) };
}

export function assertSameOriginIfCookieMutation(req: NextRequest): void {
  if (SAFE_HTTP_METHODS.has(req.method.toUpperCase())) return;
  const origin = req.headers.get("origin");
  if (!origin) return;

  const expectedHost =
    req.headers.get("x-forwarded-host")?.split(",")[0].trim() ||
    req.headers.get("host");
  if (!expectedHost) return;

  try {
    const originHost = new URL(origin).host;
    if (originHost !== expectedHost) {
      throw new ApiError(
        403,
        "Cross-origin state-changing request rejected.",
        "CSRF_ORIGIN_MISMATCH"
      );
    }
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(403, "Invalid Origin header.", "CSRF_INVALID_ORIGIN");
  }
}

export async function requireAuth(
  req: NextRequest,
  allowedRoles?: AppRole[]
): Promise<AccessTokenPayload> {
  const { token, viaCookie } = extractBearerOrCookieToken(req);
  if (!token) {
    throw new ApiError(401, "Authentication required.", "UNAUTHORIZED");
  }

  if (viaCookie) {
    assertSameOriginIfCookieMutation(req);
  }

  const payload = await verifyAccessToken(token);
  if (!payload) {
    throw new ApiError(
      401,
      "Invalid or expired access token.",
      "INVALID_TOKEN"
    );
  }

  if (allowedRoles && !allowedRoles.includes(payload.role)) {
    throw new ApiError(
      403,
      "You do not have permission to access this resource.",
      "FORBIDDEN"
    );
  }

  return payload;
}
