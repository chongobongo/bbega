import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Manufacturing_Consent } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const manufacturingConsent = Manufacturing_Consent({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-manufacturing-consent",
});

export const metadata: Metadata = {
  title: "Bill Blair's Electric Guitar Academy",
  description: "Beginner, intermediate and advanced electric guitar lessons.",
};

// Next.js already sets width=device-width and initial-scale=1.
// Zooming is left on on purpose: pinch-to-zoom matters for accessibility.
export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${manufacturingConsent.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
