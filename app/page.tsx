import type { Metadata } from "next";
import ProcurementApp from "./ProcurementApp";

export const metadata: Metadata = {
  title: "Nautica Procure — Marine Catalog & Procurement",
  description: "An internal portal for vessel purchase requests, repeat orders, and purchasing coordination.",
};

export default function Home() {
  return <ProcurementApp />;
}
