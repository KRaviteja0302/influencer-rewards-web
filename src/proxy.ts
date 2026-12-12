import { NextResponse, type NextRequest } from "next/server";

/**
 * Edge routing guard. Reads the non-sensitive `ip_role` cookie (set by the client after login) to
 * bounce obviously unauthorised navigations before any HTML renders. Real authorisation is enforced
 * by the API (Bearer token) and re-checked by the client-side <RoleGuard>.
 */
const ROLE_COOKIE = "ip_role";

const AREAS: { prefix: string; role: "ADMIN" | "INFLUENCER" }[] = [
  { prefix: "/admin", role: "ADMIN" },
  { prefix: "/influencer", role: "INFLUENCER" },
];

function homeFor(role: string | undefined): string | null {
  if (role === "ADMIN") return "/admin";
  if (role === "INFLUENCER") return "/influencer";
  return null;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const role = request.cookies.get(ROLE_COOKIE)?.value;
  const area = AREAS.find((a) => pathname === a.prefix || pathname.startsWith(`${a.prefix}/`));

  if (area) {
    if (!role) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.search = `?next=${encodeURIComponent(pathname + search)}`;
      return NextResponse.redirect(url);
    }
    if (role !== area.role) {
      const url = request.nextUrl.clone();
      const home = homeFor(role);
      url.pathname = home ?? "/login";
      url.search = home ? "" : "?reason=mobile-only";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/influencer/:path*"],
};
