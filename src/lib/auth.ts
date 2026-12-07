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
    maxAge: 60 * 15, // 15 minutes
  });
  res.cookies.set(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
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

export function extractBearerOrCookieToken(req: NextRequest): string | null {
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  return req.cookies.get(ACCESS_COOKIE_NAME)?.value ?? null;
}

export async function requireAuth(
  req: NextRequest,
  allowedRoles?: AppRole[]
): Promise<AccessTokenPayload> {
  const token = extractBearerOrCookieToken(req);
  if (!token) {
    throw new ApiError(401, "Authentication required.", "UNAUTHORIZED");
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
