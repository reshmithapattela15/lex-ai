/**
 * Clerk configuration helpers.
 *
 * Reads Clerk keys from environment variables. In development, if the keys
 * are not configured the app falls back to the existing cookie-based auth so
 * the project keeps running out-of-the-box.
 */
export const isClerkEnabled =
  typeof process !== "undefined" &&
  !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
  !!process.env.CLERK_SECRET_KEY;

export const clerkPublishableKey =
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";

export const clerkSecretKey = process.env.CLERK_SECRET_KEY ?? "";
console.log(
  "Clerk enabled:",
  !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
  !!process.env.CLERK_SECRET_KEY
);