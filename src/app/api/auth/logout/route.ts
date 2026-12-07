import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clearAuthCookies, hashRefreshToken } from "@/lib/auth";
import { REFRESH_COOKIE_NAME } from "@/lib/jwt";
import { handleApiError } from "@/lib/api-error";

export async function POST(req: NextRequest) {
  try {
    let bodyToken: string | undefined;
    try {
      const text = await req.text();
      if (text) {
        const parsed = JSON.parse(text) as { refreshToken?: string };
        bodyToken = parsed.refreshToken;
      }
    } catch {
      // Ignore empty/non-json logout body
    }

    const rawToken =
      bodyToken || req.cookies.get(REFRESH_COOKIE_NAME)?.value;

    if (rawToken) {
      const tokenHash = hashRefreshToken(rawToken);
      await prisma.refreshToken.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    const res = NextResponse.json({ message: "Logged out successfully." });
    clearAuthCookies(res, req);
    return res;
  } catch (error) {
    return handleApiError(error);
  }
}
