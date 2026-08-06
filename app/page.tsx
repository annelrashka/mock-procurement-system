import type { Metadata } from "next";
import ProcurementApp from "./ProcurementApp";

export const metadata: Metadata = {
  title: "Nautica Procure — Katalog & Pengadaan Kapal",
  description: "Portal internal untuk permintaan barang kapal, repeat order, dan koordinasi purchasing.",
};

export default function Home() {
  return <ProcurementApp />;
}
