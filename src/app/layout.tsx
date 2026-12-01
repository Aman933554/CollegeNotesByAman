import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProviders } from "@/components/providers/app-providers";

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://college-notes-by-aman.vercel.app");

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "AKTU Notes — Free B.Tech CSE & AI/ML Notes, Gateway PDFs, PYQs & Syllabus",
    template: "%s | AKTU Notes",
  },
  description:
    "Download free AKTU Notes (Gateway Classes), B.Tech 1st to 4th Year CSE & AI/ML unit-wise PDFs, AKTU PYQs, assignments, lab manuals, syllabus & AI Study Assistant — created by Aman Sharma.",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    siteName: "AKTU Notes",
    title: "AKTU Notes — Free B.Tech CSE & AI/ML Notes, Gateway PDFs & PYQs",
    description:
      "Free AKTU Notes for B.Tech CSE & CSE (AI & ML): Gateway Classes Unit 1-5 PDFs, Previous Year Question Papers, Assignments, Practicals, Syllabus & AI Exam Prep.",
    url: appUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "AKTU Notes — Free B.Tech CSE & AI/ML Notes, Gateway PDFs & PYQs",
    description:
      "Free AKTU Notes, Gateway PDFs, PYQs, Syllabus, Community & AI Study Assistant for B.Tech CSE and AI & ML.",
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "AKTU Notes",
  },
  keywords: [
    "AKTU Notes",
    "AKTU Notes PDF",
    "AKTU Gateway Notes",
    "Gateway Classes Notes PDF",
    "AKTU B.Tech Notes",
    "AKTU CSE Notes",
    "AKTU 2nd Year Notes",
    "AKTU 3rd Year Notes",
    "AKTU PYQ",
    "AKTU Syllabus",
    "CSE AI ML Notes",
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
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "AKTU Notes",
    alternateName: ["AKTU Notes Hub", "AKTU Notes by Aman Sharma", "STUDYVERSE AKTU Notes"],
    url: appUrl,
    description:
      "Free AKTU Notes, Gateway Classes PDFs, PYQs, Assignments, Lab Manuals & AI Study Assistant for B.Tech CSE and AI & ML students.",
    creator: {
      "@type": "Person",
      name: "Aman Sharma",
    },
    potentialAction: {
      "@type": "SearchAction",
      target: `${appUrl}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen font-sans antialiased selection:bg-blue-500/30 selection:text-blue-200">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
