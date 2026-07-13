import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? "macro-track-dev-secret-change-in-production",
);

const publicPaths = ["/login", "/signup"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api") || pathname.startsWith("/_next") || pathname.includes(".")) {
    return NextResponse.next();
  }

  const token = request.cookies.get("macro_track_session")?.value;
  let isAuthenticated = false;
  let onboardingComplete = false;

  if (token) {
    try {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      const user = payload.user as { onboardingComplete?: boolean };
      isAuthenticated = true;
      onboardingComplete = user?.onboardingComplete ?? false;
    } catch {
      isAuthenticated = false;
    }
  }

  if (publicPaths.includes(pathname)) {
    if (isAuthenticated) {
      const dest = onboardingComplete ? "/today" : "/onboarding";
      return NextResponse.redirect(new URL(dest, request.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/onboarding") {
    if (!isAuthenticated) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    if (onboardingComplete) {
      return NextResponse.redirect(new URL("/today", request.url));
    }
    return NextResponse.next();
  }

  if (!isAuthenticated) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (!onboardingComplete && pathname !== "/onboarding") {
    return NextResponse.redirect(new URL("/onboarding", request.url));
  }

  if (pathname === "/") {
    return NextResponse.redirect(new URL("/today", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
