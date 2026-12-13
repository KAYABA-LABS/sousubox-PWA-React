import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isPublicRoute = createRouteMatcher([
  "/",
  "/signin",
  "/signup",
  "/verify",
  "/sso-callback",
  "/learn-more",
  "/privacy",
  "/terms",
]);

// Dev-only: skips route protection; the client uses the stand-in session in lib/session.ts.
const devBypass =
  process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_DEV_BYPASS === "true";

const withClerkAuth = clerkMiddleware(async (auth, request) => {
  if (devBypass) return;

  // Didit redirects back here cross-site after KYC. Clerk can't reliably
  // read the session server-side on that hop, so let the client-side
  // Clerk session handle auth for this landing (see /kyc page guard).
  if (
    request.nextUrl.pathname === "/kyc" &&
    request.nextUrl.searchParams.get("kycReturn") === "1"
  ) {
    return;
  }

  const { userId } = await auth();

  // A session can exist mid-signup (created as soon as the phone is
  // verified, before signUp.finalize()). Don't evict the user from
  // /signup for that — the wizard navigates to /dashboard itself once
  // signUp.finalize() actually completes.
  const isSignUpRoute = request.nextUrl.pathname === "/signup";

  // Redirect authenticated users away from public auth pages
  if (userId && isPublicRoute(request) && !isSignUpRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  // Protect all non-public routes
  if (!isPublicRoute(request)) {
    await auth.protect();
  }
});

export default withClerkAuth;

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw\\.js|manifest\\.json|api/backend|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
