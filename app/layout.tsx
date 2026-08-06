import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const base = new URL(`${protocol}://${host}`);
  const image = new URL("/og.png", base).toString();

  return {
    metadataBase: base,
    title: "Nautica Procure — Katalog & Pengadaan Kapal",
    description: "Portal internal untuk permintaan barang kapal, repeat order, dan koordinasi purchasing.",
    icons: { icon: "/og.png", shortcut: "/og.png" },
    openGraph: {
      title: "Nautica Procure",
      description: "Katalog & Pengadaan Kapal",
      type: "website",
      images: [{ url: image, width: 1536, height: 1024, alt: "Nautica Procure — Katalog & Pengadaan Kapal" }],
    },
    twitter: { card: "summary_large_image", title: "Nautica Procure", description: "Katalog & Pengadaan Kapal", images: [image] },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
