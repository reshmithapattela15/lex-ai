import { clerkMiddleware } from "@clerk/nextjs/server";
import {
  NextResponse,
  type NextFetchEvent,
  type NextRequest,
} from "next/server";
import { isClerkEnabled } from "@/lib/clerk-config";

const PROTECTED_PATTERNS = [
  /^\/dashboard/,
  /^\/api\/(documents|chat|risks|compare|cases|notices|translate|templates|summarizer|compliance|analytics|calendar|history|bookmarks|versions|insights|shares|team|billing|notifications|settings|dictionary|search|help|onboarding|asr)(\/.*)?$/,
];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATTERNS.some((pattern) => pattern.test(pathname));
}

const clerkHandler = clerkMiddleware(async (auth, request) => {
  if (isProtectedPath(request.nextUrl.pathname)) {
    await auth.protect();
  }
});

export default function proxy(
  request: NextRequest,
  event: NextFetchEvent
) {
  if (!isClerkEnabled) {
    return NextResponse.next();
  }

  /*
   * Clerk must process every matched request, including /api/auth/me.
   * Public requests are processed but are not protected.
   */
  return clerkHandler(request, event);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|pdf)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/:path*",
  ],
};