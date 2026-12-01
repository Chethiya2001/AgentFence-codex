import { NextResponse, type NextRequest } from "next/server";

// Optimistic check only (cookie presence). The real session is verified
// against the database in the page via requireUser().
const SESSION_COOKIE = "af_session";

export function proxy(request: NextRequest) {
  if (!request.cookies.has(SESSION_COOKIE)) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/overview/:path*", "/agents/:path*", "/api-access/:path*", "/policies/:path*", "/requests/:path*", "/approvals/:path*", "/audit/:path*", "/users/:path*", "/settings/:path*"],
};
