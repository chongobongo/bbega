import type { Metadata } from "next";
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${manufacturingConsent.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
