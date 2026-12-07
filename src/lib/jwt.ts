import { SignJWT, jwtVerify, JWTPayload } from "jose";

export type AppRole = "ADMIN" | "STUDENT";

export interface AccessTokenPayload extends JWTPayload {
  sub: string;
  email: string;
  name: string;
  role: AppRole;
  studentId?: string;
}

export interface RefreshTokenPayload extends JWTPayload {
  sub: string;
  jti: string;
  type: "refresh";
}

export const ACCESS_COOKIE_NAME = "studentos_access_token";
export const REFRESH_COOKIE_NAME = "studentos_refresh_token";

function getAccessSecret(): Uint8Array {
  const secret =
    process.env.JWT_ACCESS_SECRET ||
    (process.env.NODE_ENV !== "production"
      ? "dev-studentos-access-secret-key-min-32"
      : "");
  if (!secret) {
    throw new Error("JWT_ACCESS_SECRET environment variable is not configured.");
  }
  return new TextEncoder().encode(secret);
}

function getRefreshSecret(): Uint8Array {
  const secret =
    process.env.JWT_REFRESH_SECRET ||
    (process.env.NODE_ENV !== "production"
      ? "dev-studentos-refresh-secret-key-min-32"
      : "");
  if (!secret) {
    throw new Error("JWT_REFRESH_SECRET environment variable is not configured.");
  }
  return new TextEncoder().encode(secret);
}

export async function signAccessToken(payload: {
  sub: string;
  email: string;
  name: string;
  role: AppRole;
  studentId?: string;
}): Promise<string> {
  const expiresIn = process.env.JWT_ACCESS_EXPIRES_IN || "15m";
  return new SignJWT({
    email: payload.email,
    name: payload.name,
    role: payload.role,
    ...(payload.studentId ? { studentId: payload.studentId } : {}),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getAccessSecret());
}

export async function signRefreshToken(
  userId: string,
  jti: string
): Promise<string> {
  const expiresIn = process.env.JWT_REFRESH_EXPIRES_IN || "7d";
  return new SignJWT({ type: "refresh" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setJti(jti)
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getRefreshSecret());
}

export async function verifyAccessToken(
  token: string
): Promise<AccessTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getAccessSecret());
    if (!payload.sub || !payload.role || !payload.email) return null;
    return payload as AccessTokenPayload;
  } catch {
    return null;
  }
}

export async function verifyRefreshToken(
  token: string
): Promise<RefreshTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getRefreshSecret());
    if (!payload.sub || !payload.jti || payload.type !== "refresh") return null;
    return payload as RefreshTokenPayload;
  } catch {
    return null;
  }
}
