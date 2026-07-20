import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import { isClerkEnabled } from "@/lib/clerk-config";

/**
 * Clerk authentication middleware.
 *
 * When Clerk keys are configured (production / linked dev environment) the
 * request is delegated to Clerk's `clerkMiddleware` which protects the
 * dashboard and authenticated API routes.
 *
 * When keys are missing (e.g. fresh local clone without a Clerk account) the
 * middleware is a transparent passthrough so the app keeps running on the
 * legacy cookie-based auth. This guarantees the project never crashes because
 * of an unconfigured Clerk instance.
 */

const PROTECTED_PATTERNS = [
  /^\/dashboard/,
  /^\/api\/(documents|chat|risks|compare|cases|notices|translate|templates|summarizer|compliance|analytics|calendar|history|bookmarks|versions|insights|shares|team|billing|notifications|settings|dictionary|search|help|onboarding|asr)(\/.*)?$/,
];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATTERNS.some((re) => re.test(pathname));
}

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/api/documents(.*)",
  "/api/chat(.*)",
  "/api/risks(.*)",
  "/api/compare(.*)",
  "/api/cases(.*)",
  "/api/notices(.*)",
  "/api/translate(.*)",
  "/api/templates(.*)",
  "/api/summarizer(.*)",
  "/api/compliance(.*)",
  "/api/analytics(.*)",
  "/api/calendar(.*)",
  "/api/history(.*)",
  "/api/bookmarks(.*)",
  "/api/versions(.*)",
  "/api/insights(.*)",
  "/api/shares(.*)",
  "/api/team(.*)",
  "/api/billing(.*)",
  "/api/notifications(.*)",
  "/api/settings(.*)",
  "/api/dictionary(.*)",
  "/api/search(.*)",
  "/api/help(.*)",
  "/api/onboarding(.*)",
  "/api/asr(.*)",
]);

// Build the Clerk handler once. Wrapped in try/catch so a missing/invalid key
// configuration never breaks the middleware module — we simply fall back to a
// passthrough.
let clerkHandler: ((req: NextRequest) => Promise<Response>) | null = null;
try {
  if (isClerkEnabled) {
    clerkHandler = clerkMiddleware(async (auth, req) => {
      if (isProtectedRoute(req)) {
        await auth.protect();
      }
    }) as (req: NextRequest) => Promise<Response>;
  }
} catch {
  // Clerk keys invalid — fall back to passthrough below.
  clerkHandler = null;
}

export default async function middleware(req: NextRequest) {
  // Transparent passthrough when Clerk is not configured.
  if (!isClerkEnabled || !clerkHandler) {
    return NextResponse.next();
  }

  // Public paths never need Clerk processing.
  if (!isProtectedPath(req.nextUrl.pathname)) {
    return NextResponse.next();
  }

  return clerkHandler(req);
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|pdf)).*)",
    // Always run for API and TRPC routes
    "/(api|trpc)(.*)",
    // Clerk auto-proxy path (must appear once, after the API/TRPC matcher)
    "/__clerk/:path*",
  ],
};
