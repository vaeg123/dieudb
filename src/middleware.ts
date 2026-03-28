import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";
import { NextResponse } from "next/server";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { nextUrl } = req;
  const session = req.auth;
  const isLoggedIn = !!session;

  const isCreatorRoute = nextUrl.pathname.startsWith("/creator");
  const isAuthRoute =
    nextUrl.pathname.startsWith("/login") ||
    nextUrl.pathname.startsWith("/register");

  if (isAuthRoute && isLoggedIn) {
    const redirectTo =
      session?.user?.role === "CREATOR" ? "/creator/dashboard" : "/explore";
    return NextResponse.redirect(new URL(redirectTo, nextUrl));
  }

  if (isCreatorRoute && !isLoggedIn) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }

  if (isCreatorRoute && session?.user?.role === "LEARNER") {
    return NextResponse.redirect(new URL("/explore", nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
