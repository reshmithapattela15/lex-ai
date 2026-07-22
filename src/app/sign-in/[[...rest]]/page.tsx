import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background mesh-bg p-4">
      <SignIn
        forceRedirectUrl="/"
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