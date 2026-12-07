import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  verifyAccessToken,
} from "@/lib/jwt";

const ADMIN_ROUTES = ["/dashboard", "/students", "/courses"];
const STUDENT_ROUTES = ["/student"];

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isAdminRoute = matchesPrefix(pathname, ADMIN_ROUTES);
  const isStudentRoute = matchesPrefix(pathname, STUDENT_ROUTES);
  const isLoginRoute = pathname === "/login";

  if (!isAdminRoute && !isStudentRoute && !isLoginRoute) {
    return NextResponse.next();
  }

  const accessToken = req.cookies.get(ACCESS_COOKIE_NAME)?.value;
  const refreshToken = req.cookies.get(REFRESH_COOKIE_NAME)?.value;

  const payload = accessToken ? await verifyAccessToken(accessToken) : null;

  if (isLoginRoute) {
    if (payload) {
      const target = payload.role === "ADMIN" ? "/dashboard" : "/student";
      return NextResponse.redirect(new URL(target, req.url));
    }
    return NextResponse.next();
  }

  // Protected routes: require valid access token or valid refresh session
  if (!payload) {
    if (refreshToken) {
      // Allow shell to mount so AuthContext can silently refresh the expired access token
      return NextResponse.next();
    }
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Server-side Role-Based Access Control on protected pages
  if (isAdminRoute && payload.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/student", req.url));
  }

  if (isStudentRoute && payload.role !== "STUDENT") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/dashboard/:path*",
    "/students/:path*",
    "/courses/:path*",
    "/student/:path*",
  ],
};
