import type { Metadata } from "next";
import { isClerkConfigured } from "@/lib/auth";
import { AppShell } from "@/components/layout/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "PulseAI — B2B Customer Feedback & Sentiment Intelligence",
  description:
    "AI-powered multi-channel customer feedback analytics, local PII scrubbing, topic extraction, and executive business insights.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const clerkEnabled = isClerkConfigured();

  const content = <AppShell clerkEnabled={clerkEnabled}>{children}</AppShell>;

  if (clerkEnabled) {
    const { ClerkProvider } = await import("@clerk/nextjs");
    return (
      <ClerkProvider>
        <html lang="en">
          <body className="font-sans antialiased bg-[#F6F7F9] text-[#111827]">
            {content}
          </body>
        </html>
      </ClerkProvider>
    );
  }

  return (
    <html lang="en">
      <body className="font-sans antialiased bg-[#F6F7F9] text-[#111827]">
        {content}
      </body>
    </html>
  );
}
