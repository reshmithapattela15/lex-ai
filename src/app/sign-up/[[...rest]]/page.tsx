import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background mesh-bg p-4">
      <SignUp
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