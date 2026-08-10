import type { Metadata } from "next";
import ProcurementApp from "./ProcurementApp";

export const metadata: Metadata = {
  title: "Nautica Procure — Marine Catalog & Procurement",
  description: "An internal portal for vessel requests, Marine Technical approval, logistics signatures, and DPM preparation.",
};

export default function Home() {
  return <ProcurementApp />;
}
