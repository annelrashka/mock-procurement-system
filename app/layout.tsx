import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const base = new URL(`${protocol}://${host}`);
  const image = new URL("/og-en.png", base).toString();

  return {
    metadataBase: base,
    title: "Nautica Procure — Marine Catalog & Procurement",
    description: "An internal portal for vessel requests, Marine Technical approval, logistics signatures, and DPM preparation.",
    icons: { icon: "/og-en.png", shortcut: "/og-en.png" },
    openGraph: {
      title: "Nautica Procure",
      description: "Marine Catalog & Procurement",
      type: "website",
      images: [{ url: image, width: 1536, height: 1024, alt: "Nautica Procure — Marine Catalog & Procurement" }],
    },
    twitter: { card: "summary_large_image", title: "Nautica Procure", description: "Marine Catalog & Procurement", images: [image] },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
