import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

/** One UI face for headings, labels, and data */
const sans = Geist({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "OrnaERP — Jewellery Business OS",
  description:
    "All-in-one jewellery ERP: inventory, GST billing, kitty schemes, karigar jobs, girvi, catalog, multi-branch, and reports.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${sans.variable} antialiased`}>{children}</body>
    </html>
  );
}
