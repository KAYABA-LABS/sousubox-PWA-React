import type { Metadata, Viewport } from "next";
import { isDevBypassEnabled } from "@/lib/dev";
import { Inter } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ClerkProvider } from "@clerk/nextjs";
import { AuthTokenProvider } from "@/components/AuthTokenProvider";
import { SWRegistration } from "@/components/SWRegistration";
import { ThemeProvider } from "@/context/ThemeContext";
import { ReducedMotionProvider } from "@/components/motion/ReducedMotionProvider";
import { Toaster } from "@/components/ui/sonner";
import "./Index.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sousubox - Your Premium Digital Account",
  description:
    "A modern, secure space to manage your funds with clarity and confidence. Bank-level security meets exceptional design.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Sousubox",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F8F6" },
    { media: "(prefers-color-scheme: dark)", color: "#0A0F0C" },
  ],
};

const devBypass = isDevBypassEnabled();

if (devBypass && typeof window === "undefined") {
  // Server-side: log that bypass is active
  console.log("[DEV] Clerk authentication bypassed");
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const content = (
    <ThemeProvider>
      <html lang="en" suppressHydrationWarning>
        <body
          className={`${inter.variable} antialiased`}
        >
          <a href="#main-content" className="skip-link">
            Skip to main content
          </a>
          <div id="app-root">
            <ReducedMotionProvider>{children}</ReducedMotionProvider>
          </div>
          <Toaster position="top-center" />
          <SWRegistration />
          <SpeedInsights />
        </body>
      </html>
    </ThemeProvider>
  );

  // if (devBypass) return content;

  return (
    <ClerkProvider>
      <AuthTokenProvider>{content}</AuthTokenProvider>
    </ClerkProvider>
  );
}
