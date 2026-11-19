import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/jwt";

const PROTECTED = ["/hall", "/characters", "/campaigns", "/feedback", "/room"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySession(token) : null;

  const isProtected = PROTECTED.some((prefix) => pathname.startsWith(prefix));

  if (isProtected && !session) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Note: a valid JWT can outlive its user row (database reset). The login page
  // resolves the user from the database, so it must stay reachable.
  return NextResponse.next();
}

export const config = {
  matcher: ["/hall/:path*", "/characters/:path*", "/campaigns/:path*", "/feedback", "/room/:path*", "/login", "/register"],
};
