import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/components/auth-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LexAI – AI Legal Assistant for Smarter Contract Review",
  description:
    "Upload contracts, understand legal language, detect risks, compare agreements, search previous cases and chat with your legal documents using AI.",
  keywords: [
    "LexAI",
    "AI Legal Assistant",
    "Contract Review",
    "Legal AI",
    "Risk Detection",
    "Contract Analysis",
    "Legal Tech",
  ],
  authors: [{ name: "LexAI Team" }],
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "LexAI – AI Legal Assistant",
    description:
      "AI-powered legal document analysis, contract review, risk detection and case law search.",
    siteName: "LexAI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "LexAI – AI Legal Assistant",
    description:
      "AI-powered legal document analysis, contract review, risk detection and case law search.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            {children}
            <Toaster />
            <SonnerToaster
              position="bottom-right"
              theme="system"
              richColors
              closeButton
            />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
