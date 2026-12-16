import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isLoggedIn = request.cookies.get("tixora_session")?.value === "1";
  const role = request.cookies.get("tixora_role")?.value;

  if (pathname === "/" || pathname === "/landing") {
    if (isLoggedIn) {
      return NextResponse.redirect(
        new URL(["staff", "admin", "super_admin"].includes(role || "") ? "/admin" : "/home", request.url),
      );
    }
    return NextResponse.next();
  }

  if (pathname === "/home" || pathname.startsWith("/home/")) {
    if (!isLoggedIn) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (["staff", "admin", "super_admin"].includes(role || "")) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
  }

  const STAFF_ALLOWED_PATHS = [
    "/admin/artists",
    "/admin/catalog",
    "/admin/events",
    "/admin/orders",
    "/admin/scan",
    "/admin/profile",
  ];

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!isLoggedIn) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    if (!["staff", "admin", "super_admin"].includes(role || "")) {
      return NextResponse.redirect(new URL("/home", request.url));
    }
    if (
      role === "staff" &&
      pathname !== "/admin" &&
      !STAFF_ALLOWED_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))
    ) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/landing", "/home", "/home/:path*", "/admin", "/admin/:path*"],
};
