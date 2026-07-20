import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { isClerkEnabled } from "@/lib/clerk-config";

export async function POST() {
  // Always clear the legacy cookie session.
  await destroySession();

  // When Clerk is enabled, the actual Clerk session is cleared client-side via
  // the <UserButton /> / signOut() helper. This endpoint just clears our local
  // cookie fallback.
  if (isClerkEnabled) {
    return NextResponse.json({ success: true, clerk: true });
  }

  return NextResponse.json({ success: true });
}
