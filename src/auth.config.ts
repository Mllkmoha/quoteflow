import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  providers: [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = Boolean(auth?.user);
      const isProtectedRoute =
        nextUrl.pathname === "/" ||
        nextUrl.pathname.startsWith("/leads") ||
        nextUrl.pathname.startsWith("/follow-ups") ||
        nextUrl.pathname.startsWith("/automation") ||
        nextUrl.pathname.startsWith("/analytics") ||
        nextUrl.pathname.startsWith("/settings");

      if (isProtectedRoute) {
        return isLoggedIn;
      }

      if (nextUrl.pathname === "/login" && isLoggedIn) {
        return Response.redirect(new URL("/", nextUrl));
      }

      return true;
    },
  },
} satisfies NextAuthConfig;
