import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { QueryProvider } from "@/components/layout/query-provider";
import { ClerkProvider } from "@clerk/nextjs";

export const metadata: Metadata = {
  title: {
    default: "DayFlow — Personal Productivity Suite",
    template: "%s | DayFlow",
  },
  description:
    "Premium personal productivity management system for engineering leaders and high-performers.",
  openGraph: {
    title: "DayFlow — Personal Productivity Suite",
    description:
      "Tasks, calendar, habits, focus timer, technical interview PKM, subscriptions, and analytics in one workspace.",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

  const content = (
    <ThemeProvider defaultTheme="system" storageKey="dayflow-theme">
      <QueryProvider>{children}</QueryProvider>
    </ThemeProvider>
  );

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground antialiased font-sans">
        {publishableKey && !publishableKey.includes("sample_key") ? (
          <ClerkProvider publishableKey={publishableKey}>
            {content}
          </ClerkProvider>
        ) : (
          content
        )}
      </body>
    </html>
  );
}
