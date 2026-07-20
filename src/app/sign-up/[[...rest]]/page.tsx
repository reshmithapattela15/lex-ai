import { SignUp } from "@clerk/nextjs";
import { isClerkEnabled } from "@/lib/clerk-config";
import { LegacyAuthRedirect } from "@/components/auth/legacy-auth-redirect";

export default function SignUpPage() {
  // When Clerk isn't configured, bounce users to the in-app legacy auth view.
  if (!isClerkEnabled) {
    return <LegacyAuthRedirect mode="signup" />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background mesh-bg p-4">
      <SignUp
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
