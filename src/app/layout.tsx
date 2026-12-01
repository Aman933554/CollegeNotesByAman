import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProviders } from "@/components/providers/app-providers";

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "STUDYVERSE — Your Entire B.Tech Journey, One Platform.",
    template: "%s | STUDYVERSE",
  },
  description:
    "Complete B.Tech CSE & CSE (AI & ML) learning ecosystem with subject-wise notes, PYQs, assignments, practical files, syllabus, peer community, and an AI Study Assistant.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: "STUDYVERSE",
    title: "STUDYVERSE — Your Entire B.Tech Journey, One Platform.",
    description:
      "B.Tech CSE & CSE (AI & ML) Notes, Previous Year Question Papers, Assignments, Practicals, Syllabus Explorer, Community Q&A & AI Exam Prep.",
    url: appUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "STUDYVERSE — Your Entire B.Tech Journey, One Platform.",
    description:
      "Notes, PYQs, Syllabus, Community & AI Study Assistant for B.Tech CSE and AI & ML.",
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "STUDYVERSE",
  },
  keywords: [
    "STUDYVERSE",
    "B.Tech CSE Notes",
    "CSE AI ML Notes",
    "AKTU PYQ",
    "Engineering Notes",
    "AI Study Assistant",
    "Aman Sharma",
  ],
  authors: [{ name: "Aman Sharma" }],
  creator: "Aman Sharma",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#060a17" },
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen font-sans antialiased selection:bg-blue-500/30 selection:text-blue-200">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
