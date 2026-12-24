import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

/** One UI face for headings, labels, and data. Bundled locally so builds never depend on reaching Google Fonts. */
const sans = localFont({
  src: "../../node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2",
  weight: "100 900",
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
