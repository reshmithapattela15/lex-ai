import { SignIn } from "@clerk/nextjs";
import { isClerkEnabled } from "@/lib/clerk-config";
import { LegacyAuthRedirect } from "@/components/auth/legacy-auth-redirect";

export default function SignInPage() {
  // When Clerk isn't configured, bounce users to the in-app legacy auth view.
  if (!isClerkEnabled) {
    return <LegacyAuthRedirect mode="login" />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background mesh-bg p-4">
      <SignIn
        appearance={{
          elements: {
            rootBox: "w-full",
            card: "glass shadow-2xl rounded-3xl",
          },
        }}
      />
    </div>
  );
}
