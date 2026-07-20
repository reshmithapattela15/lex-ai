"use client";

import { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { shadcn } from "@clerk/ui/themes";
import { isClerkEnabled, clerkPublishableKey } from "@/lib/clerk-config";

/**
 * Wraps the app with ClerkProvider when Clerk keys are configured.
 *
 * When keys are missing (e.g. local dev without a Clerk account), the
 * children render unchanged so the app keeps working with the legacy
 * cookie-based auth. This guarantees the app never crashes because of an
 * unconfigured Clerk instance.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  if (!isClerkEnabled || !clerkPublishableKey) {
    return <>{children}</>;
  }

  return (
    <ClerkProvider
      appearance={{ theme: shadcn }}
      publishableKey={clerkPublishableKey}
    >
      {children}
    </ClerkProvider>
  );
}
