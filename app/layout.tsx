import type { Metadata, Viewport } from "next";

import { Onest } from "next/font/google";

import "./globals.css";

const onest = Onest({
  subsets: ["latin", "cyrillic"],
  variable: "--font-onest",
});

export const metadata: Metadata = {
  title: "Flow",
  description: "A personal workspace for focused work.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#0a101d",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${onest.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
