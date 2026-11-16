import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

const BASE_URL = "https://www.apurbotradeinternational.com";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "Apurbo Trade International | First Class Contractor & Supplier",
    template: "%s | Apurbo Trade International",
  },
  description:
    "Apurbo Trade International is a Bangladesh-based contractor, supplier and engineering service provider offering construction, procurement, industrial, HVAC, fire safety and technical solutions.",
  keywords: [
    "Apurbo Trade International",
    "contractor Bangladesh",
    "supplier Bangladesh",
    "construction company Bangladesh",
    "engineering service provider Bangladesh",
    "procurement and supply Bangladesh",
    "industrial equipment supplier Bangladesh",
    "HVAC solutions Bangladesh",
    "fire safety equipment Bangladesh",
    "ATI Bangladesh",
  ],
  authors: [{ name: "Apurbo Trade International" }],
  creator: "Apurbo Trade International",
  publisher: "Apurbo Trade International",
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: BASE_URL,
    siteName: "Apurbo Trade International",
    title: "Apurbo Trade International | First Class Contractor & Supplier",
    description:
      "Bangladesh-based contractor, supplier and engineering service provider — construction, procurement, industrial and technical solutions.",
    images: [
      {
        url: "/images/og/og-image.webp",
        width: 1200,
        height: 630,
        alt: "Apurbo Trade International",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Apurbo Trade International | Contractor & Supplier",
    description:
      "Bangladesh-based contractor, supplier and engineering service provider.",
    images: ["/images/og/og-image.webp"],
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {children}
      </body>
    </html>
  );
}
