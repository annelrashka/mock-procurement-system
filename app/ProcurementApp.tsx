"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Variant = {
  id: number;
  brand: string;
  partNumber: string;
  dimensions: string;
  specifications: string;
  imageUrl: string;
  unit: string;
};

type CatalogItem = {
  id: number;
  itemCode: string;
  itemName: string;
  category: string;
  variants: Variant[];
};

type PurchaseRequest = {
  id: number;
  request_code: string;
  vessel_name: string;
  order_type: "NEW" | "REPEAT";
  variant_id: number | null;
  new_item_name: string | null;
  contact_person: string | null;
  contact_phone: string | null;
  notes: string;
  quantity: number;
  needed_by: string | null;
  priority: "NORMAL" | "URGENT";
  status: "PENDING" | "COORDINATING" | "APPROVED" | "REJECTED";
  created_at: string;
  item_name: string | null;
  item_code: string | null;
  brand: string | null;
  part_number: string | null;
  image_url: string | null;
  dimensions: string | null;
  unit?: string;
};

type View = "overview" | "request" | "catalog" | "purchasing";
type OrderType = "NEW" | "REPEAT";

type RequestGroup = {
  code: string;
  requests: PurchaseRequest[];
  createdAt: string;
  vesselName: string;
  priority: PurchaseRequest["priority"];
  status: PurchaseRequest["status"];
};

type ShowcaseData = {
  version: number;
  catalog: CatalogItem[];
  requests: PurchaseRequest[];
};

type NewRequestPayload = {
  vesselName: FormDataEntryValue | null;
  orderType: OrderType;
  variantId: number | "" | null;
  newItemName: FormDataEntryValue | null;
  contactPerson: FormDataEntryValue | null;
  contactPhone: FormDataEntryValue | null;
  notes: FormDataEntryValue | null;
  quantity: number;
  neededBy: FormDataEntryValue | null;
  priority: FormDataEntryValue | null;
};

type ConversionPayload = {
  requestId: number;
  category: FormDataEntryValue | null;
  brand: FormDataEntryValue | null;
  partNumber: FormDataEntryValue | null;
  dimensions: FormDataEntryValue | null;
  specifications: FormDataEntryValue | null;
  imageUrl: FormDataEntryValue | null;
};

const SHOWCASE_STORAGE_KEY = "nautica-procure-showcase-v4";
const DEFAULT_PART_IMAGE = "https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=900&q=82";

const scannedRequisitionLines = [
  { itemName: "Intake Valve", partNumber: "210-H03-004", dimensions: "Maker drawing", quantity: 4, unit: "pcs" },
  { itemName: "Exhaust Valve", partNumber: "210-H03-025", dimensions: "Maker drawing", quantity: 4, unit: "pcs" },
  { itemName: "Cone Piece of Split Valve", partNumber: "210-03-009", dimensions: "Maker drawing", quantity: 24, unit: "pcs" },
  { itemName: "Cylinder Head Copper Shim", partNumber: "210-01-037", dimensions: "Maker drawing", quantity: 8, unit: "pcs" },
  { itemName: "Collar", partNumber: "GB/T 895.2-1986", dimensions: "Ø 25 mm", quantity: 24, unit: "pcs" },
  { itemName: "Valve Oil Seal", partNumber: "210-03-400", dimensions: "Maker drawing", quantity: 24, unit: "pcs" },
  { itemName: "Sealing Gasket", partNumber: "210-03-0208", dimensions: "Maker drawing", quantity: 12, unit: "pcs" },
  { itemName: "Intake Valve Seat", partNumber: "210-03-002A", dimensions: "Maker drawing", quantity: 24, unit: "pcs" },
  { itemName: "Exhaust Valve Seat", partNumber: "210-H03-002A", dimensions: "Maker drawing", quantity: 24, unit: "pcs" },
  { itemName: "O-Ring Cooling Cylinder Head", partNumber: "GB/T 3452.1-2005", dimensions: "112 × 5.3 mm", quantity: 12, unit: "pcs" },
  { itemName: "O-Ring Coupling Valve", partNumber: "GB/T 3452.1-2005", dimensions: "23.6 × 3.55 mm", quantity: 24, unit: "pcs" },
  { itemName: "O-Ring Dexel", partNumber: "GB/T 3452.1-2005", dimensions: "300 × 7 mm", quantity: 12, unit: "pcs" },
  { itemName: "Upper Main Bearing", partNumber: "210-01-050", dimensions: "Maker drawing", quantity: 8, unit: "pcs", remark: "For steel crankshaft" },
  { itemName: "Under Main Bearing", partNumber: "210-001-051", dimensions: "Maker drawing", quantity: 8, unit: "pcs", remark: "For steel crankshaft" },
  { itemName: "Rear End Upper Main Bearing", partNumber: "210-01-052", dimensions: "Maker drawing", quantity: 4, unit: "pcs", remark: "For steel crankshaft" },
  { itemName: "Rear End Under Main Bearing", partNumber: "210-01-053", dimensions: "Maker drawing", quantity: 4, unit: "pcs", remark: "For steel crankshaft" },
  { itemName: "Nozzle Injector", partNumber: "L23-1101000", dimensions: "Maker drawing", quantity: 12, unit: "pcs" },
  { itemName: "Injector Body", partNumber: "6133.100.200", dimensions: "Maker drawing", quantity: 2, unit: "set" },
  { itemName: "O-Ring Injector", partNumber: "GB/T 3452.1-2005", dimensions: "63 × 3.55 mm", quantity: 12, unit: "pcs" },
  { itemName: "Sealing Gasket Injector", partNumber: "210-52-002", dimensions: "Maker drawing", quantity: 15, unit: "pcs" },
  { itemName: "Pin Injector", partNumber: "210-52-012", dimensions: "Maker drawing", quantity: 15, unit: "pcs" },
  { itemName: "Packing Washer Exhaust", partNumber: "210-53-010A", dimensions: "Maker drawing", quantity: 12, unit: "pcs" },
  { itemName: "Gasket Assy for Cylinder Exhaust", partNumber: "210-10-1100", dimensions: "Maker drawing", quantity: 12, unit: "pcs" },
  { itemName: "Gasket Assy for Fore End Turbocharger", partNumber: "G210-10-600", dimensions: "Maker drawing", quantity: 12, unit: "pcs" },
  { itemName: "Lower Bearing (Metal Jalan)", partNumber: "210-00-004A", dimensions: "Maker drawing", quantity: 5, unit: "pcs" },
  { itemName: "Upper Bearing (Metal Jalan)", partNumber: "210-00-003", dimensions: "Maker drawing", quantity: 5, unit: "pcs" },
  { itemName: "Piston Body", partNumber: "210-05-001", dimensions: "Maker drawing", quantity: 6, unit: "pcs" },
  { itemName: "Piston Pin", partNumber: "210-05-006", dimensions: "Maker drawing", quantity: 6, unit: "pcs" },
] as const;

const enginePartImages = [
  "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=900&q=82",
  "https://images.unsplash.com/photo-1530124566582-a618bc2615dc?auto=format&fit=crop&w=900&q=82",
  "https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=900&q=82",
  DEFAULT_PART_IMAGE,
];

const scannedCatalog: CatalogItem[] = scannedRequisitionLines.map((line, index) => ({
  id: 101 + index,
  itemCode: `ENG-${String(101 + index).padStart(3, "0")}`,
  itemName: line.itemName,
  category: "Engine & Propulsion",
  variants: [{
    id: 1001 + index,
    brand: "Zichai",
    partNumber: line.partNumber,
    dimensions: line.dimensions,
    specifications: `For Zichai 6210-series main engine${"remark" in line ? ` · ${line.remark}` : ""}`,
    imageUrl: enginePartImages[index % enginePartImages.length],
    unit: line.unit,
  }],
}));

const baseCatalog: CatalogItem[] = [
  {
    id: 1,
    itemCode: "ENG-001",
    itemName: "Impeller Water Pump",
    category: "Engine & Propulsion",
    variants: [
      { id: 101, brand: "Jabsco", partNumber: "6730-0001", dimensions: "Ø 51 mm × 22 mm", specifications: "6 blades, neoprene, brass hub", imageUrl: "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=900&q=82", unit: "pcs" },
      { id: 102, brand: "Johnson", partNumber: "09-1027B", dimensions: "Ø 57 mm × 31.5 mm", specifications: "12 blades, neoprene, spline drive", imageUrl: "https://images.unsplash.com/photo-1530124566582-a618bc2615dc?auto=format&fit=crop&w=900&q=82", unit: "pcs" },
    ],
  },
  {
    id: 2,
    itemCode: "ENG-002",
    itemName: "Main Engine Oil Filter",
    category: "Engine & Propulsion",
    variants: [
      { id: 201, brand: "Caterpillar", partNumber: "1R-0716", dimensions: "H 230 mm × OD 110 mm", specifications: "Advanced efficiency engine oil filter", imageUrl: "https://images.unsplash.com/photo-1632823471565-1ecdf5c6d7f1?auto=format&fit=crop&w=900&q=82", unit: "pcs" },
      { id: 202, brand: "Donaldson", partNumber: "P554005", dimensions: "H 260 mm × OD 118 mm", specifications: "Full-flow lube filter, spin-on", imageUrl: "https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=900&q=82", unit: "pcs" },
    ],
  },
  {
    id: 3,
    itemCode: "FUE-001",
    itemName: "Fuel Filter Water Separator",
    category: "Fuel System",
    variants: [
      { id: 301, brand: "Racor", partNumber: "R90T", dimensions: "H 290 mm × OD 120 mm", specifications: "10 micron, spin-on fuel/water separator", imageUrl: "https://images.unsplash.com/photo-1625047509248-ec889cbff17f?auto=format&fit=crop&w=900&q=82", unit: "pcs" },
      { id: 302, brand: "Fleetguard", partNumber: "FS1000", dimensions: "H 248 mm × OD 94 mm", specifications: "Fuel/water separator, 10 micron", imageUrl: "https://images.unsplash.com/photo-1513828583688-c52646db42da?auto=format&fit=crop&w=900&q=82", unit: "pcs" },
    ],
  },
  {
    id: 4,
    itemCode: "ENG-014",
    itemName: "V-Belt Alternator",
    category: "Engine & Propulsion",
    variants: [
      { id: 401, brand: "Mitsuboshi", partNumber: "A-42", dimensions: "Top width 13 mm × L 1,067 mm", specifications: "Wrapped classical V-belt, heat resistant", imageUrl: "https://images.unsplash.com/photo-1621905252472-943afaa20e20?auto=format&fit=crop&w=900&q=82", unit: "pcs" },
      { id: 402, brand: "Bando", partNumber: "RAF-2420", dimensions: "Width 12.5 mm × L 1,060 mm", specifications: "Raw-edge cogged belt", imageUrl: "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=900&q=82", unit: "pcs" },
    ],
  },
  {
    id: 5,
    itemCode: "ELC-007",
    itemName: "Navigation Light LED",
    category: "Electrical",
    variants: [
      { id: 501, brand: "Aqua Signal", partNumber: "AS-34-STBD", dimensions: "Ø 90 mm × H 105 mm", specifications: "Starboard green, 12/24 VDC, IP67", imageUrl: "https://images.unsplash.com/photo-1500930287596-c1ecaa373bb2?auto=format&fit=crop&w=900&q=82", unit: "pcs" },
    ],
  },
  {
    id: 6,
    itemCode: "SAF-003",
    itemName: "Portable Fire Extinguisher",
    category: "Safety Equipment",
    variants: [
      { id: 601, brand: "Servvo", partNumber: "DCP-6KG", dimensions: "H 520 mm × Ø 160 mm", specifications: "ABC dry chemical powder, 6 kg, marine bracket", imageUrl: "https://images.unsplash.com/photo-1603398938378-e54eab446dde?auto=format&fit=crop&w=900&q=82", unit: "unit" },
    ],
  },
];

const dummyCatalog: CatalogItem[] = [...scannedCatalog, ...baseCatalog];

const scannedRequests: PurchaseRequest[] = scannedRequisitionLines.map((line, index) => ({
  id: 101 + index,
  request_code: "MJM/004/07/26",
  vessel_name: "LCT BERLY",
  order_type: "REPEAT",
  variant_id: 1001 + index,
  new_item_name: null,
  contact_person: null,
  contact_phone: null,
  notes: `Engine department · Jakarta area · Scanned requisition line ${index + 1}.${"remark" in line ? ` ${line.remark}.` : ""}`,
  quantity: line.quantity,
  needed_by: null,
  priority: "URGENT",
  status: "PENDING",
  created_at: "2026-07-27T09:00:00+07:00",
  item_name: line.itemName,
  item_code: `ENG-${String(101 + index).padStart(3, "0")}`,
  brand: "Zichai",
  part_number: line.partNumber,
  image_url: enginePartImages[index % enginePartImages.length],
  dimensions: line.dimensions,
  unit: line.unit,
}));

const dummyRequests: PurchaseRequest[] = [
  ...scannedRequests,
  { id: 1, request_code: "PR-260809-A1B2", vessel_name: "KM Bahari 01", order_type: "REPEAT", variant_id: 101, new_item_name: null, contact_person: null, contact_phone: null, notes: "Replacement scheduled for the next docking period.", quantity: 2, needed_by: "2026-08-16", priority: "NORMAL", status: "PENDING", created_at: "2026-08-09T08:15:00+07:00", item_name: "Impeller Water Pump", item_code: "ENG-001", brand: "Jabsco", part_number: "6730-0001", image_url: baseCatalog[0].variants[0].imageUrl, dimensions: "Ø 51 mm × 22 mm", unit: "pcs" },
  { id: 2, request_code: "PR-260808-C3D4", vessel_name: "KM Samudra Jaya", order_type: "NEW", variant_id: null, new_item_name: "Main Engine Sea Water Pump", contact_person: "Budi Santoso / Chief Engineer", contact_phone: "+62 812 4400 8821", notes: "The mechanical seal is leaking. A nameplate photo is available.", quantity: 1, needed_by: "2026-08-12", priority: "URGENT", status: "COORDINATING", created_at: "2026-08-08T14:30:00+07:00", item_name: null, item_code: null, brand: null, part_number: null, image_url: null, dimensions: null },
  { id: 3, request_code: "PR-260807-E5F6", vessel_name: "KM Bahari 01", order_type: "REPEAT", variant_id: 201, new_item_name: null, contact_person: null, contact_phone: null, notes: "Stock for the 1,000-hour service.", quantity: 4, needed_by: "2026-08-18", priority: "NORMAL", status: "APPROVED", created_at: "2026-08-07T10:00:00+07:00", item_name: "Main Engine Oil Filter", item_code: "ENG-002", brand: "Caterpillar", part_number: "1R-0716", image_url: baseCatalog[1].variants[0].imageUrl, dimensions: "H 230 mm × OD 110 mm", unit: "pcs" },
  { id: 4, request_code: "PR-260806-G7H8", vessel_name: "KM Nusantara 05", order_type: "REPEAT", variant_id: 301, new_item_name: null, contact_person: null, contact_phone: null, notes: "Water was found in the existing filter bowl.", quantity: 6, needed_by: "2026-08-15", priority: "URGENT", status: "PENDING", created_at: "2026-08-06T09:20:00+07:00", item_name: "Fuel Filter Water Separator", item_code: "FUE-001", brand: "Racor", part_number: "R90T", image_url: baseCatalog[2].variants[0].imageUrl, dimensions: "H 290 mm × OD 120 mm", unit: "pcs" },
  { id: 5, request_code: "PR-260805-J9K2", vessel_name: "KM Samudra Jaya", order_type: "NEW", variant_id: null, new_item_name: "Gearbox Pressure Gauge", contact_person: "Dimas / Second Engineer", contact_phone: "+62 813 7781 2045", notes: "The old gauge range is unreadable. Please confirm the thread connection.", quantity: 2, needed_by: "2026-08-20", priority: "NORMAL", status: "COORDINATING", created_at: "2026-08-05T16:45:00+07:00", item_name: null, item_code: null, brand: null, part_number: null, image_url: null, dimensions: null },
  { id: 6, request_code: "PR-260804-L3M4", vessel_name: "KM Bahari 01", order_type: "REPEAT", variant_id: 501, new_item_name: null, contact_person: null, contact_phone: null, notes: "The starboard light is dim and the housing is cracked.", quantity: 1, needed_by: "2026-08-11", priority: "NORMAL", status: "APPROVED", created_at: "2026-08-04T11:10:00+07:00", item_name: "Navigation Light LED", item_code: "ELC-007", brand: "Aqua Signal", part_number: "AS-34-STBD", image_url: baseCatalog[4].variants[0].imageUrl, dimensions: "Ø 90 mm × H 105 mm", unit: "pcs" },
  { id: 7, request_code: "PR-260802-N5P6", vessel_name: "KM Nusantara 05", order_type: "REPEAT", variant_id: 601, new_item_name: null, contact_person: null, contact_phone: null, notes: "Replace units that have passed their inspection date.", quantity: 3, needed_by: "2026-08-09", priority: "NORMAL", status: "REJECTED", created_at: "2026-08-02T13:00:00+07:00", item_name: "Portable Fire Extinguisher", item_code: "SAF-003", brand: "Servvo", part_number: "DCP-6KG", image_url: baseCatalog[5].variants[0].imageUrl, dimensions: "H 520 mm × Ø 160 mm", unit: "unit" },
];

function freshDummyData(): ShowcaseData {
  return JSON.parse(JSON.stringify({ version: 4, catalog: dummyCatalog, requests: dummyRequests })) as ShowcaseData;
}

function readShowcaseData(): ShowcaseData {
  const stored = window.localStorage.getItem(SHOWCASE_STORAGE_KEY);
  if (!stored) {
    const seeded = freshDummyData();
    window.localStorage.setItem(SHOWCASE_STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }
  const parsed = JSON.parse(stored) as ShowcaseData;
  if (parsed.version !== 4 || !Array.isArray(parsed.catalog) || !Array.isArray(parsed.requests)) {
    const seeded = freshDummyData();
    window.localStorage.setItem(SHOWCASE_STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }
  return parsed;
}

function writeShowcaseData(data: ShowcaseData) {
  window.localStorage.setItem(SHOWCASE_STORAGE_KEY, JSON.stringify(data));
}

function cleanLocalValue(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function createLocalRequest(payload: NewRequestPayload) {
  const data = readShowcaseData();
  const variant = data.catalog.flatMap((item) => item.variants.map((entry) => ({ item, entry }))).find(({ entry }) => entry.id === payload.variantId);
  const now = new Date();
  const id = Math.max(0, ...data.requests.map((entry) => entry.id)) + 1;
  const code = `PR-${now.toISOString().slice(2, 10).replaceAll("-", "")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const created: PurchaseRequest = {
    id,
    request_code: code,
    vessel_name: cleanLocalValue(payload.vesselName),
    order_type: payload.orderType,
    variant_id: payload.orderType === "REPEAT" ? Number(payload.variantId) : null,
    new_item_name: payload.orderType === "NEW" ? cleanLocalValue(payload.newItemName) : null,
    contact_person: payload.orderType === "NEW" ? cleanLocalValue(payload.contactPerson) : null,
    contact_phone: payload.orderType === "NEW" ? cleanLocalValue(payload.contactPhone) : null,
    notes: cleanLocalValue(payload.notes),
    quantity: Math.max(1, Number(payload.quantity) || 1),
    needed_by: cleanLocalValue(payload.neededBy) || null,
    priority: payload.priority === "URGENT" ? "URGENT" : "NORMAL",
    status: payload.orderType === "NEW" ? "COORDINATING" : "PENDING",
    created_at: now.toISOString(),
    item_name: variant?.item.itemName ?? null,
    item_code: variant?.item.itemCode ?? null,
    brand: variant?.entry.brand ?? null,
    part_number: variant?.entry.partNumber ?? null,
    image_url: variant?.entry.imageUrl ?? null,
    dimensions: variant?.entry.dimensions ?? null,
    unit: variant?.entry.unit ?? "pcs",
  };
  data.requests.unshift(created);
  writeShowcaseData(data);
  return created;
}

function updateLocalRequestStatus(id: number, status: PurchaseRequest["status"]) {
  const data = readShowcaseData();
  const target = data.requests.find((entry) => entry.id === id);
  if (!target) throw new Error("Request not found.");
  target.status = status;
  writeShowcaseData(data);
  return target;
}

function updateLocalRequestStatuses(ids: number[], status: PurchaseRequest["status"]) {
  const data = readShowcaseData();
  const targets = data.requests.filter((entry) => ids.includes(entry.id));
  if (targets.length !== ids.length) throw new Error("One or more request lines could not be found.");
  targets.forEach((entry) => { entry.status = status; });
  writeShowcaseData(data);
  return targets;
}

function convertLocalRequest(payload: ConversionPayload) {
  const data = readShowcaseData();
  const target = data.requests.find((entry) => entry.id === payload.requestId);
  if (!target || target.order_type !== "NEW" || !target.new_item_name) throw new Error("This request cannot be converted.");
  const partNumber = cleanLocalValue(payload.partNumber).toUpperCase();
  if (data.catalog.some((item) => item.variants.some((variant) => variant.partNumber.toUpperCase() === partNumber))) throw new Error("This part number already exists in the Master Catalog.");

  let item = data.catalog.find((entry) => entry.itemName.toLowerCase() === target.new_item_name?.toLowerCase());
  if (!item) {
    const nextItemId = Math.max(0, ...data.catalog.map((entry) => entry.id)) + 1;
    item = { id: nextItemId, itemCode: `ITM-${String(nextItemId).padStart(3, "0")}`, itemName: target.new_item_name, category: cleanLocalValue(payload.category), variants: [] };
    data.catalog.push(item);
  }
  const variant: Variant = {
    id: Math.max(0, ...data.catalog.flatMap((entry) => entry.variants.map((entryVariant) => entryVariant.id))) + 1,
    brand: cleanLocalValue(payload.brand),
    partNumber,
    dimensions: cleanLocalValue(payload.dimensions),
    specifications: cleanLocalValue(payload.specifications),
    imageUrl: cleanLocalValue(payload.imageUrl) || DEFAULT_PART_IMAGE,
    unit: "pcs",
  };
  item.variants.push(variant);
  Object.assign(target, { order_type: "REPEAT", variant_id: variant.id, status: "PENDING", item_name: item.itemName, item_code: item.itemCode, brand: variant.brand, part_number: variant.partNumber, image_url: variant.imageUrl, dimensions: variant.dimensions, unit: variant.unit });
  writeShowcaseData(data);
  return target;
}

const navItems: Array<{ id: View; label: string; mark: string }> = [
  { id: "overview", label: "Dashboard", mark: "⌂" },
  { id: "request", label: "New request", mark: "+" },
  { id: "catalog", label: "Parts catalog", mark: "▦" },
  { id: "purchasing", label: "Approval queue", mark: "✓" },
];

const statusLabel = {
  PENDING: "Pending",
  COORDINATING: "Coordinating",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

function groupStatus(requests: PurchaseRequest[]): PurchaseRequest["status"] {
  if (requests.every((item) => item.status === "APPROVED")) return "APPROVED";
  if (requests.every((item) => item.status === "REJECTED")) return "REJECTED";
  if (requests.some((item) => item.status === "COORDINATING")) return "COORDINATING";
  if (requests.some((item) => item.status === "PENDING")) return "PENDING";
  return requests[0]?.status ?? "PENDING";
}

function groupRequests(requests: PurchaseRequest[]): RequestGroup[] {
  const grouped = new Map<string, PurchaseRequest[]>();
  requests.forEach((request) => {
    const lines = grouped.get(request.request_code) ?? [];
    lines.push(request);
    grouped.set(request.request_code, lines);
  });
  return Array.from(grouped.entries()).map<RequestGroup>(([code, lines]) => ({
    code,
    requests: lines,
    createdAt: lines[0].created_at,
    vesselName: lines[0].vessel_name,
    priority: lines.some((item) => item.priority === "URGENT") ? "URGENT" : "NORMAL",
    status: groupStatus(lines),
  })).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));
}

function todayForInput(days = 0) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export default function ProcurementApp() {
  const [view, setView] = useState<View>("overview");
  const [mobileNav, setMobileNav] = useState(false);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  async function loadData() {
    try {
      const data = readShowcaseData();
      setCatalog(data.catalog);
      setRequests(data.requests);
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const initialLoad = window.setTimeout(loadData, 0);
    const syncTabs = (event: StorageEvent) => {
      if (event.key === SHOWCASE_STORAGE_KEY) loadData();
    };
    window.addEventListener("storage", syncTabs);
    return () => {
      window.clearTimeout(initialLoad);
      window.removeEventListener("storage", syncTabs);
    };
  }, []);

  function navigate(next: View) {
    setView(next);
    setMobileNav(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function announce(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3600);
  }

  function resetDemo() {
    if (!window.confirm("Reset all changes and restore the original demo data?")) return;
    window.localStorage.removeItem(SHOWCASE_STORAGE_KEY);
    loadData();
    announce("The showcase data has been restored to its original state.");
    navigate("overview");
  }

  const pendingCount = groupRequests(requests.filter((item) => item.status === "PENDING")).length;
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "is-open" : ""}`}>
        <div className="brand" aria-label="Nautica Procure">
          <div className="brand-mark"><span>NP</span></div>
          <div><strong>Nautica</strong><small>Procure</small></div>
        </div>

        <nav aria-label="Primary navigation">
          <p className="nav-eyebrow">WORKSPACE</p>
          {navItems.map((item) => (
            <button key={item.id} type="button" aria-current={view === item.id ? "page" : undefined} className={`nav-button ${view === item.id ? "active" : ""}`} onClick={() => navigate(item.id)}>
              <span className="nav-mark">{item.mark}</span>
              <span>{item.label}</span>
              {item.id === "purchasing" && pendingCount > 0 && <em>{pendingCount}</em>}
            </button>
          ))}
        </nav>

        <div className="sidebar-help">
          <span className="help-dot">↺</span>
          <div><strong>Showcase mode</strong><p>Data is stored in this browser</p><button type="button" onClick={resetDemo}>Reset demo data</button></div>
        </div>
        <div className="profile-card">
          <div className="avatar">AR</div>
          <div><strong>Andi Rahmat</strong><small>Chief Engineer</small></div>
          <span>•••</span>
        </div>
      </aside>

      {mobileNav && <button className="nav-backdrop" aria-label="Close menu" onClick={() => setMobileNav(false)} />}

      <main className="main-area">
        <header className="topbar">
          <button className="menu-button" aria-label="Open menu" onClick={() => setMobileNav(true)}>☰</button>
          <div className="topbar-context"><div className="vessel-chip"><span className="online-dot" /> <small>Current workspace</small><strong>LCT BERLY</strong></div><span className="showcase-badge">LOCAL SHOWCASE</span></div>
          <div className="top-actions">
            <div className="sync-state"><span>✓</span><div><small>Storage</small><strong>Saved locally</strong></div></div>
          </div>
        </header>

        <div className="content">
          {loading && <LoadingState />}
          {!loading && error && <ErrorState message={error} retry={loadData} />}
          {!loading && !error && view === "overview" && (
            <Overview requests={requests} catalog={catalog} onNavigate={navigate} />
          )}
          {!loading && !error && view === "request" && (
            <RequestForm catalog={catalog} onSubmitted={async (message) => { await loadData(); announce(message); navigate("overview"); }} />
          )}
          {!loading && !error && view === "catalog" && <CatalogView catalog={catalog} />}
          {!loading && !error && view === "purchasing" && (
            <PurchasingView requests={requests} onUpdated={async (message) => { await loadData(); announce(message); }} />
          )}
        </div>
      </main>
      {toast && <div className="toast" role="status" aria-live="polite"><span>✓</span>{toast}</div>}
    </div>
  );
}

function LoadingState() {
  return <div className="loading-state"><div className="loader" /><strong>Preparing your workspace</strong><p>Loading the catalog and latest requests…</p></div>;
}

function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return <div className="error-state"><span>!</span><h2>Unable to load data</h2><p>{message}</p><button className="primary-button" onClick={retry}>Try again</button></div>;
}

function PageHeading({ eyebrow, title, copy, action }: { eyebrow?: string; title: string; copy: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1><p>{copy}</p></div>{action}</div>;
}

function Overview({ requests, catalog, onNavigate }: { requests: PurchaseRequest[]; catalog: CatalogItem[]; onNavigate: (view: View) => void }) {
  const groups = groupRequests(requests);
  const openGroups = groups.filter((group) => group.status === "PENDING" || group.status === "COORDINATING");
  const pendingLines = requests.filter((item) => item.status === "PENDING").length;
  const coordinatingGroups = groups.filter((group) => group.status === "COORDINATING").length;
  const approvedGroups = groups.filter((group) => group.status === "APPROVED").length;
  return <>
    <PageHeading
      eyebrow="OPERATIONS OVERVIEW"
      title="Good morning, Andi."
      copy="Review vessel requirements, validate specifications, and move approved parts to purchasing."
      action={<button type="button" className="primary-button" onClick={() => onNavigate("request")}><span>＋</span>New request</button>}
    />

    <section className="hero-panel">
      <div className="hero-copy"><span className="mini-label">LCT BERLY · URGENT</span><h2>One requisition, 28 engine spare-part lines</h2><p>MJM/004/07/26 is grouped into a single review so Purchasing can validate the complete vessel requirement without losing line-item detail.</p></div>
      <div className="hero-actions">
        <button type="button" onClick={() => onNavigate("purchasing")}><span className="action-icon repeat">✓</span><div><strong>Review requisition</strong><small>Validate all 28 lines together</small></div><b>→</b></button>
        <button type="button" onClick={() => onNavigate("catalog")}><span className="action-icon new">⌕</span><div><strong>Find a verified part</strong><small>Search maker and part number</small></div><b>→</b></button>
      </div>
    </section>

    <section className="stats-grid" aria-label="Procurement statistics">
      <article><span className="stat-icon blue">▤</span><div><small>Active requisitions</small><strong>{openGroups.length}</strong><p>Grouped by request number</p></div></article>
      <article><span className="stat-icon amber">!</span><div><small>Lines awaiting approval</small><strong>{pendingLines}</strong><p>Includes the LCT BERLY batch</p></div></article>
      <article><span className="stat-icon green">✓</span><div><small>Approved requisitions</small><strong>{approvedGroups}</strong><p>Ready for PO processing</p></div></article>
      <article><span className="stat-icon violet">⌁</span><div><small>Needs coordination</small><strong>{coordinatingGroups}</strong><p>Specifications still incomplete</p></div></article>
    </section>

    <section className="split-layout">
      <div className="panel request-list-panel">
        <div className="panel-heading"><div><h3>Recent requisitions</h3><p>Requests are grouped by requisition number</p></div><button type="button" className="text-button" onClick={() => onNavigate("purchasing")}>Open queue <span>→</span></button></div>
        {groups.length === 0 ? <EmptyRequests onCreate={() => onNavigate("request")} /> : (
          <div className="request-list">
            {groups.slice(0, 5).map((group) => <RequestRow key={group.code} group={group} />)}
          </div>
        )}
      </div>
      <div className="panel catalog-spotlight">
        <div className="panel-heading"><div><h3>Catalog coverage</h3><p>{catalog.reduce((sum, item) => sum + item.variants.length, 0)} verified specifications</p></div><button type="button" className="text-button" onClick={() => onNavigate("catalog")}>Browse all</button></div>
        <div className="spotlight-stack">
          {catalog.slice(0, 3).map((item, index) => <article key={item.id}>
            <div className={`part-thumb tone-${index}`} style={{ backgroundImage: `url(${item.variants[0]?.imageUrl})` }}><span>{item.itemCode}</span></div>
            <div><strong>{item.itemName}</strong><small>{item.variants[0]?.brand} · {item.variants[0]?.partNumber}</small></div><span>›</span>
          </article>)}
        </div>
      </div>
    </section>
  </>;
}

function EmptyRequests({ onCreate }: { onCreate: () => void }) {
  return <div className="empty-state"><span>▤</span><strong>No requests yet</strong><p>Your latest requests will appear here.</p><button onClick={onCreate}>Create the first request</button></div>;
}

function RequestRow({ group }: { group: RequestGroup }) {
  const first = group.requests[0];
  const title = group.requests.length > 1 ? `${group.requests.length} engine spare-part lines` : first.order_type === "NEW" ? first.new_item_name : first.item_name;
  return <article className="request-row">
    <div className={`request-type ${first.order_type === "NEW" ? "new" : "repeat"}`}>{group.requests.length > 1 ? group.requests.length : first.order_type === "NEW" ? "+" : "↻"}</div>
    <div className="request-main"><strong>{title}</strong><small>{group.code} · {group.vesselName}</small></div>
    <div className="request-meta"><span className={`status ${group.status.toLowerCase()}`}>{statusLabel[group.status]}</span><small>{formatDate(group.createdAt)}</small></div>
  </article>;
}

function RequestForm({ catalog, onSubmitted }: { catalog: CatalogItem[]; onSubmitted: (message: string) => void }) {
  const [orderType, setOrderType] = useState<OrderType>("REPEAT");
  const [itemId, setItemId] = useState<number | "">(catalog[0]?.id ?? "");
  const [variantId, setVariantId] = useState<number | "">(catalog[0]?.variants[0]?.id ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const selectedItem = catalog.find((item) => item.id === itemId);
  const selectedVariant = selectedItem?.variants.find((variant) => variant.id === variantId);

  function changeItem(value: string) {
    const nextId = Number(value);
    const next = catalog.find((item) => item.id === nextId);
    setItemId(nextId);
    setVariantId(next?.variants[0]?.id ?? "");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFormError("");
    const data = new FormData(event.currentTarget);
    const payload = {
      vesselName: data.get("vesselName"),
      orderType,
      variantId: orderType === "REPEAT" ? variantId : null,
      newItemName: data.get("newItemName"),
      contactPerson: data.get("contactPerson"),
      contactPhone: data.get("contactPhone"),
      notes: data.get("notes"),
      quantity: Number(data.get("quantity")),
      neededBy: data.get("neededBy"),
      priority: data.get("priority"),
    };
    try {
      const result = createLocalRequest(payload);
      onSubmitted(`Request ${result.request_code} was saved in this browser.`);
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : "Unable to submit the request.");
    } finally {
      setSubmitting(false);
    }
  }

  return <>
    <PageHeading eyebrow="PURCHASE REQUEST" title="Create a new request" copy="Enter the vessel requirement. Purchasing will receive the ticket automatically." />
    <form className="request-form" onSubmit={submit}>
      <section className="form-panel">
        <div className="section-heading"><span>1</span><div><h2>Select the order type</h2><p>The next steps will adapt to your selection.</p></div></div>
        <div className="order-type-grid" role="group" aria-label="Order type">
          <button type="button" aria-pressed={orderType === "REPEAT"} className={orderType === "REPEAT" ? "selected" : ""} onClick={() => setOrderType("REPEAT")}>
            <span className="radio-ring"><i /></span><div className="choice-icon">↻</div><strong>Repeat order</strong><p>The part is already available and verified in the master catalog.</p><small>Faster process</small>
          </button>
          <button type="button" aria-pressed={orderType === "NEW"} className={orderType === "NEW" ? "selected" : ""} onClick={() => setOrderType("NEW")}>
            <span className="radio-ring"><i /></span><div className="choice-icon orange">＋</div><strong>New item</strong><p>The part is not yet available and requires specification coordination.</p><small>Coordination required</small>
          </button>
        </div>
      </section>

      <section className="form-panel">
        <div className="section-heading"><span>2</span><div><h2>{orderType === "REPEAT" ? "Select a catalog part" : "New item details"}</h2><p>{orderType === "REPEAT" ? "Confirm that the photo, part number, and dimensions match." : "Provide enough information for purchasing to contact the vessel PIC."}</p></div></div>
        {orderType === "REPEAT" ? <div className="repeat-form-grid">
          <div className="fields-stack">
            <label>Item name<select value={itemId} onChange={(event) => changeItem(event.target.value)} required>{catalog.map((item) => <option key={item.id} value={item.id}>{item.itemName}</option>)}</select></label>
            <label>Brand & part number<select value={variantId} onChange={(event) => setVariantId(Number(event.target.value))} required>{selectedItem?.variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.brand} — {variant.partNumber}</option>)}</select></label>
            <p className="field-note"><span>i</span> Only verified parts can be selected for repeat orders.</p>
          </div>
          {selectedVariant && <article className="variant-preview">
            <div className="preview-image" style={{ backgroundImage: `url(${selectedVariant.imageUrl})` }}><span>Reference photo</span></div>
            <div className="preview-copy"><small>{selectedItem?.itemCode}</small><h3>{selectedItem?.itemName}</h3><div><span>Brand<strong>{selectedVariant.brand}</strong></span><span>Part number<strong>{selectedVariant.partNumber}</strong></span><span>Dimensions<strong>{selectedVariant.dimensions}</strong></span><span>Unit<strong>{selectedVariant.unit}</strong></span></div><p>✓ Specifications verified by purchasing</p></div>
          </article>}
        </div> : <div className="new-item-grid">
          <label className="full-field">Item name / description<input name="newItemName" required placeholder="Example: Main Engine Sea Water Pump" /></label>
          <label>Vessel PIC<input name="contactPerson" required placeholder="Chief Engineer / First Engineer" /></label>
          <label>Phone / WhatsApp<input name="contactPhone" required placeholder="Example: +62 812 3456 7890" /></label>
          <div className="coordination-note full-field"><span>☎</span><div><strong>Purchasing will contact the PIC</strong><p>Prepare item photos, the nameplate, and dimensions to speed up part-number validation.</p></div></div>
        </div>}
      </section>

      <section className="form-panel">
        <div className="section-heading"><span>3</span><div><h2>Requirement details</h2><p>Set the quantity, required date, and priority.</p></div></div>
        <div className="details-grid">
          <label>Vessel / site name<input name="vesselName" defaultValue="LCT BERLY" required /></label>
          <label>Quantity<input name="quantity" type="number" min="1" defaultValue="1" required /></label>
          <label>Required date<input name="neededBy" type="date" min={todayForInput()} defaultValue={todayForInput(7)} /></label>
          <label>Priority<select name="priority" defaultValue="NORMAL"><option value="NORMAL">Normal</option><option value="URGENT">Urgent — operations are affected</option></select></label>
          <label className="full-field">Additional notes<textarea name="notes" rows={4} placeholder="Add the installation location, fault symptoms, or other important information…" /></label>
        </div>
      </section>
      {formError && <div className="form-error" role="alert">! {formError}</div>}
      <div className="form-submit"><p><span>✓</span> The Purchasing Office can review this information.</p><button className="primary-button" disabled={submitting}>{submitting ? "Submitting…" : "Submit request"}<span>→</span></button></div>
    </form>
  </>;
}

function CatalogView({ catalog }: { catalog: CatalogItem[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const categories = ["All categories", ...Array.from(new Set(catalog.map((item) => item.category)))];
  const filtered = useMemo(() => catalog.filter((item) => {
    const matchesQuery = `${item.itemName} ${item.itemCode} ${item.variants.map((v) => `${v.brand} ${v.partNumber}`).join(" ")}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (category === "All categories" || item.category === category);
  }), [catalog, query, category]);
  const rows = filtered.flatMap((item) => item.variants.map((variant) => ({ item, variant })));
  return <>
    <PageHeading eyebrow="MASTER DATA" title="Verified parts catalog" copy="Search technical references by item name, maker, code, or part number." action={<div className="catalog-count"><strong>{catalog.reduce((sum, x) => sum + x.variants.length, 0)}</strong><span>Verified specifications</span></div>} />
    <section className="catalog-surface" aria-label="Parts catalog">
      <div className="catalog-toolbar">
        <label className="search-field"><span aria-hidden="true">⌕</span><span className="sr-only">Search parts catalog</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search item, maker, or part number" /></label>
        <label className="category-filter"><span className="sr-only">Filter by category</span><select value={category} onChange={(e) => setCategory(e.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
        <span className="results-count" aria-live="polite">{rows.length} {rows.length === 1 ? "result" : "results"}</span>
      </div>
      {rows.length > 0 ? <div className="catalog-table-wrap">
        <table className="catalog-table">
          <thead><tr><th scope="col">Part</th><th scope="col">Maker</th><th scope="col">Part / standard no.</th><th scope="col">Dimensions</th><th scope="col">Unit</th><th scope="col"><span className="sr-only">Verification</span></th></tr></thead>
          <tbody>{rows.map(({ item, variant }) => <tr key={variant.id}>
            <td><div className="table-part"><div className="table-thumb" style={{ backgroundImage: `url(${variant.imageUrl})` }} /><div><strong>{item.itemName}</strong><small>{item.itemCode} · {item.category}</small></div></div></td>
            <td><strong className="maker-name">{variant.brand}</strong></td>
            <td><code>{variant.partNumber}</code></td>
            <td><span>{variant.dimensions}</span><small className="table-spec">{variant.specifications}</small></td>
            <td>{variant.unit}</td>
            <td><span className="verified-badge">✓ Verified</span></td>
          </tr>)}</tbody>
        </table>
      </div> : <div className="empty-state catalog-empty"><span>⌕</span><strong>No parts found</strong><p>Try another keyword or category.</p></div>}
    </section>
  </>;
}

function PurchasingView({ requests, onUpdated }: { requests: PurchaseRequest[]; onUpdated: (message: string) => void }) {
  const [filter, setFilter] = useState("ACTIVE");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [busyGroup, setBusyGroup] = useState<string | null>(null);
  const [convertId, setConvertId] = useState<number | null>(null);
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const visible = requests.filter((item) => filter === "ALL" || (filter === "ACTIVE" ? ["PENDING", "COORDINATING"].includes(item.status) : item.status === filter));
  const visibleGroups = groupRequests(visible);

  async function updateStatus(id: number, status: string) {
    setBusyId(id);
    setActionError("");
    try {
      const result = updateLocalRequestStatus(id, status as PurchaseRequest["status"]);
      onUpdated(`Status for ${result.request_code} was updated.`);
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : "Unable to update the status.");
    } finally {
      setBusyId(null);
    }
  }

  async function updateGroupStatus(code: string, ids: number[], status: PurchaseRequest["status"]) {
    setBusyGroup(code);
    setActionError("");
    try {
      updateLocalRequestStatuses(ids, status);
      onUpdated(`${code} was updated for ${ids.length} line ${ids.length === 1 ? "item" : "items"}.`);
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : "Unable to update the requisition.");
    } finally {
      setBusyGroup(null);
    }
  }

  return <>
    <PageHeading eyebrow="PURCHASING OFFICE" title="Approval queue" copy="Review complete requisitions, validate line-item specifications, and release approved parts to the PO process." action={<div className="queue-summary"><span><i className="amber-dot" />{groupRequests(requests.filter((x) => x.status === "COORDINATING")).length} coordinating</span><span><i className="blue-dot" />{groupRequests(requests.filter((x) => x.status === "PENDING")).length} pending</span></div>} />
    <div className="filter-tabs" role="tablist" aria-label="Filter approval queue">{[["ACTIVE", "Active"], ["PENDING", "Pending"], ["COORDINATING", "Coordinating"], ["APPROVED", "Approved"], ["ALL", "All"]].map(([value, label]) => <button type="button" role="tab" aria-selected={filter === value} key={value} className={filter === value ? "active" : ""} onClick={() => setFilter(value)}>{label}</button>)}</div>
    <div className="purchasing-list">
      {actionError && <div className="form-error" role="alert">! {actionError}</div>}
      {visibleGroups.map((group) => group.requests.length > 1 ? <BulkRequestCard
        key={group.code}
        group={group}
        expanded={expandedGroup === group.code}
        busy={busyGroup === group.code}
        onToggle={() => setExpandedGroup(expandedGroup === group.code ? null : group.code)}
        onUpdate={(ids, status) => updateGroupStatus(group.code, ids, status)}
      /> : <SingleRequestCard
        key={group.code}
        request={group.requests[0]}
        busy={busyId === group.requests[0].id}
        converting={convertId === group.requests[0].id}
        onUpdate={(status) => updateStatus(group.requests[0].id, status)}
        onToggleConvert={() => setConvertId(convertId === group.requests[0].id ? null : group.requests[0].id)}
        onConverted={() => { setConvertId(null); onUpdated(`${group.requests[0].new_item_name} was added to the Master Catalog and is ready for PO review.`); }}
      />)}
      {visibleGroups.length === 0 && <div className="empty-state purchase-empty"><span>✓</span><strong>This queue is clear</strong><p>There are no requisitions with this status.</p></div>}
    </div>
  </>;
}

function BulkRequestCard({ group, expanded, busy, onToggle, onUpdate }: { group: RequestGroup; expanded: boolean; busy: boolean; onToggle: () => void; onUpdate: (ids: number[], status: PurchaseRequest["status"]) => void }) {
  const shown = expanded ? group.requests : group.requests.slice(0, 6);
  const pendingIds = group.requests.filter((item) => item.status === "PENDING").map((item) => item.id);
  const activeIds = group.requests.filter((item) => item.status === "PENDING" || item.status === "COORDINATING").map((item) => item.id);
  const totalQuantity = group.requests.reduce((sum, item) => sum + item.quantity, 0);
  return <article className="purchase-ticket bulk-ticket">
    <div className="ticket-head"><div><span className={`status ${group.status.toLowerCase()}`}>{statusLabel[group.status]}</span>{group.priority === "URGENT" && <span className="urgent-badge">Urgent</span>}<small>{group.code}</small></div><time>{formatDate(group.createdAt)}</time></div>
    <div className="batch-overview">
      <div className="batch-icon">▤</div>
      <div><p>ENGINE DEPARTMENT · JAKARTA</p><h2>Engine spare-parts requisition</h2><span>{group.requests.length} line items · {totalQuantity} total units · {group.vesselName}</span></div>
      <div className="batch-source"><small>Source</small><strong>Scanned vessel form</strong></div>
    </div>
    <div className="batch-table-wrap">
      <table className="batch-table">
        <thead><tr><th scope="col">Line</th><th scope="col">Item</th><th scope="col">Maker</th><th scope="col">Part / standard no.</th><th scope="col">Qty</th><th scope="col">Status</th></tr></thead>
        <tbody>{shown.map((request, index) => <tr key={request.id}>
          <td>{index + 1}</td><td><strong>{request.item_name}</strong><small>{request.dimensions}</small></td><td>{request.brand}</td><td><code>{request.part_number}</code></td><td>{request.quantity} {request.unit ?? "pcs"}</td><td><span className={`status ${request.status.toLowerCase()}`}>{statusLabel[request.status]}</span></td>
        </tr>)}</tbody>
      </table>
    </div>
    {group.requests.length > 6 && <button type="button" className="show-lines-button" onClick={onToggle}>{expanded ? "Show fewer lines" : `Show all ${group.requests.length} lines`}<span>{expanded ? "↑" : "↓"}</span></button>}
    {activeIds.length > 0 && <div className="ticket-actions batch-actions"><p>Actions apply to all eligible lines in this view.</p><button type="button" className="reject-button" disabled={busy} onClick={() => onUpdate(activeIds, "REJECTED")}>Reject eligible lines</button>{pendingIds.length > 0 && <button type="button" className="primary-button" disabled={busy} onClick={() => onUpdate(pendingIds, "APPROVED")}>{busy ? "Processing…" : `Approve ${pendingIds.length} lines`}<span>→</span></button>}</div>}
  </article>;
}

function SingleRequestCard({ request, busy, converting, onUpdate, onToggleConvert, onConverted }: { request: PurchaseRequest; busy: boolean; converting: boolean; onUpdate: (status: PurchaseRequest["status"]) => void; onToggleConvert: () => void; onConverted: () => void }) {
  return <article className="purchase-ticket">
    <div className="ticket-head"><div><span className={`status ${request.status.toLowerCase()}`}>{statusLabel[request.status]}</span>{request.priority === "URGENT" && <span className="urgent-badge">Urgent</span>}<small>{request.request_code}</small></div><time>{formatDate(request.created_at)}</time></div>
    <div className="ticket-content">
      <div className={`ticket-visual ${request.order_type.toLowerCase()}`} style={request.image_url ? { backgroundImage: `url(${request.image_url})` } : undefined}><span>{request.order_type === "NEW" ? "+" : "↻"}</span></div>
      <div className="ticket-main"><p>{request.order_type === "NEW" ? "NEW ITEM" : "REPEAT ORDER"}</p><h2>{request.order_type === "NEW" ? request.new_item_name : request.item_name}</h2>{request.order_type === "REPEAT" ? <div className="ticket-spec"><span>{request.brand}</span><strong>{request.part_number}</strong><small>{request.dimensions}</small></div> : <div className="pic-contact"><span>☎</span><div><small>Coordination PIC</small><strong>{request.contact_person} · {request.contact_phone}</strong></div></div>}<p className="ticket-note">{request.notes || "No additional notes."}</p></div>
      <dl className="ticket-details"><div><dt>Vessel / Site</dt><dd>{request.vessel_name}</dd></div><div><dt>Quantity</dt><dd>{request.quantity} {request.unit ?? "pcs"}</dd></div><div><dt>Required</dt><dd>{request.needed_by ? formatDate(request.needed_by) : "Not specified"}</dd></div></dl>
    </div>
    <div className="ticket-actions">
      {request.status !== "REJECTED" && request.status !== "APPROVED" && <button type="button" className="reject-button" disabled={busy} onClick={() => onUpdate("REJECTED")}>Reject</button>}
      {request.order_type === "NEW" && request.status === "COORDINATING" && <button type="button" className="secondary-button" disabled={busy} onClick={onToggleConvert}>{converting ? "Close form" : "Complete specifications"}</button>}
      {request.status === "PENDING" && <button type="button" className="primary-button" disabled={busy} onClick={() => onUpdate("APPROVED")}>{busy ? "Processing…" : "Approve & send to PO"}<span>→</span></button>}
    </div>
    {converting && <ConversionForm request={request} onCancel={onToggleConvert} onConverted={onConverted} />}
  </article>;
}

function ConversionForm({ request, onCancel, onConverted }: { request: PurchaseRequest; onCancel: () => void; onConverted: () => void }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const payload = {
      requestId: request.id,
      category: data.get("category"),
      brand: data.get("brand"),
      partNumber: data.get("partNumber"),
      dimensions: data.get("dimensions"),
      specifications: data.get("specifications"),
      imageUrl: data.get("imageUrl"),
    };

    try {
      convertLocalRequest(payload);
      onConverted();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to save the specifications.");
    } finally {
      setSubmitting(false);
    }
  }

  return <form className="conversion-form" onSubmit={submit}>
    <div className="conversion-heading"><div><span>✓</span><h3>Coordinated specifications</h3></div><p>This data will become a new Master Catalog variant for future repeat orders.</p></div>
    <div className="conversion-grid">
      <label>Category<select name="category" defaultValue="Engine & Propulsion" required><option>Engine & Propulsion</option><option>Fuel System</option><option>Electrical</option><option>Deck Machinery</option><option>Safety Equipment</option><option>Consumables</option></select></label>
      <label>Brand<input name="brand" required placeholder="Example: Yanmar" /></label>
      <label>Part number<input name="partNumber" required placeholder="Example: 119810-35150" /></label>
      <label>Dimensions<input name="dimensions" required placeholder="Example: 230 × Ø 110 mm" /></label>
      <label className="full-field">Technical specifications<textarea name="specifications" rows={3} placeholder="Material, capacity, blade count, connection type, or other technical details…" /></label>
      <label className="full-field">Reference photo URL <small>Optional — a standard image will be used if left blank</small><input name="imageUrl" type="url" placeholder="https://…" /></label>
    </div>
    {error && <div className="form-error">! {error}</div>}
    <div className="conversion-actions"><button type="button" className="reject-button" onClick={onCancel}>Cancel</button><button className="primary-button" disabled={submitting}>{submitting ? "Saving…" : "Save to Master Catalog"}<span>→</span></button></div>
  </form>;
}
