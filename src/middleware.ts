import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { isDevBypassEnabled } from "@/lib/dev";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

const isPublicRoute = createRouteMatcher([
  "/",
  "/signin",
  "/signup",
  "/verify",
  "/sso-callback",
  "/learn-more",
  "/privacy",
  "/terms",
  "/dev/bypass",
  // Invite links: the page itself sends signed-out visitors to sign in with the code kept.
  "/pools/join",
]);

// Public routes a signed-in user may still open (not bounced to /dashboard).
const isSharedRoute = createRouteMatcher(["/pools/join"]);

const withClerkAuth = clerkMiddleware(async (auth, request) => {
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
  if (userId && isPublicRoute(request) && !isSignUpRoute && !isSharedRoute(request)) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  // Protect all non-public routes
  if (!isPublicRoute(request)) {
    await auth.protect();
  }
});

export default function middleware(request: NextRequest, event: NextFetchEvent) {
  if (isDevBypassEnabled()) {
    if (request.nextUrl.pathname === "/signin" || request.nextUrl.pathname === "/signup") {
      const url = request.nextUrl.clone();
      url.pathname = "/dashboard";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  return withClerkAuth(request, event);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw\\.js|manifest\\.json|api/backend|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
