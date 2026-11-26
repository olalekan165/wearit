import { NextResponse, type NextRequest } from "next/server";

/**
 * Fast path only: sends visitors with no admin cookie straight to sign-in so
 * admin pages don't flash. It is NOT the security check; every admin page and
 * action still calls requireAdmin(), which validates the session in Neon.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  if (request.cookies.has("latpachams_admin")) return NextResponse.next();
  const login = new URL("/admin/login", request.url);
  login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
