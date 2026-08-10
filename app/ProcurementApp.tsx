"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import gasketCylinderImage from "./img/gasket_cilinder.jpeg";
import gasketManifoldImage from "./img/gasket_manifold.jpeg";
import mainBearingImage from "./img/main_bearing.jpeg";
import pistonImage from "./img/piston.jpeg";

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
  site_name: string;
  approval_stage: ApprovalStage;
  order_type: "NEW" | "REPEAT";
  variant_id: number | null;
  new_item_name: string | null;
  contact_person: string | null;
  contact_phone: string | null;
  notes: string;
  quantity: number;
  needed_by: string | null;
  priority: "URGENT" | "NORMAL" | "ROUTINE" | "PROJECT";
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

type View = "overview" | "request" | "catalog" | "approvals";
type OrderType = "NEW" | "REPEAT";
type ItemKind = "SERVICE" | "DECK" | "MACHINERY";
type ApprovalStage = "MECHANIC_OPERATIONAL" | "MARINE_TECHNICAL" | "LOGISTICS_HO" | "SITE_LOGISTICS" | "DPM_READY" | "REJECTED";

type RequestGroup = {
  code: string;
  requests: PurchaseRequest[];
  createdAt: string;
  vesselName: string;
  siteName: string;
  priority: PurchaseRequest["priority"];
  status: PurchaseRequest["status"];
  approvalStage: ApprovalStage;
};

type DashboardRequest = {
  code: string;
  vessel: string;
  site: string;
  summary: string;
  stage: ApprovalStage;
  priority: PurchaseRequest["priority"];
  createdAt: string;
};

type ShowcaseData = {
  version: number;
  catalog: CatalogItem[];
  requests: PurchaseRequest[];
};

type NewRequestPayload = {
  vesselName: FormDataEntryValue | null;
  siteName: FormDataEntryValue | null;
  orderType: OrderType;
  itemKind: ItemKind;
  variantId: number | "" | null;
  repeatItemName: FormDataEntryValue | null;
  itemDetail: FormDataEntryValue | null;
  newItemName: FormDataEntryValue | null;
  contactPerson: FormDataEntryValue | null;
  contactPhone: FormDataEntryValue | null;
  notes: FormDataEntryValue | null;
  quantity: number;
  neededBy: FormDataEntryValue | null;
  priority: FormDataEntryValue | null;
};

const SHOWCASE_STORAGE_KEY = "nautica-procure-showcase-v7";

const dummyCatalog: CatalogItem[] = [
  { id: 1, itemCode: "ENG-YM-001", itemName: "Ring Piston", category: "Machinery Parts", variants: [{ id: 101, brand: "Yanmar", partNumber: "726650-22502", dimensions: "Engine type 6 HAL-N", specifications: "Piston ring set for Yanmar 6 HAL-N", imageUrl: pistonImage.src, unit: "set" }] },
  { id: 2, itemCode: "ENG-YM-002", itemName: "Gasket Manifold Exhaust", category: "Machinery Parts", variants: [{ id: 201, brand: "Yanmar", partNumber: "126634-13212", dimensions: "Engine type 6 HAL-N", specifications: "Exhaust manifold gasket for Yanmar 6 HAL-N", imageUrl: gasketManifoldImage.src, unit: "pcs" }] },
  { id: 3, itemCode: "ENG-YM-003", itemName: "Gasket Cylinder Head", category: "Machinery Parts", variants: [{ id: 301, brand: "Yanmar", partNumber: "126650-01334", dimensions: "Engine type 6 HAL-N", specifications: "Cylinder head gasket for Yanmar 6 HAL-N", imageUrl: gasketCylinderImage.src, unit: "pcs" }] },
  { id: 4, itemCode: "ENG-YM-004", itemName: "Main Bearing 0.25", category: "Machinery Parts", variants: [{ id: 401, brand: "Yanmar", partNumber: "129900-02340", dimensions: "Engine type 6 HAL-N · 0.25 undersize", specifications: "Main bearing for Yanmar 6 HAL-N", imageUrl: mainBearingImage.src, unit: "set" }] },
];

const dummyRequests: PurchaseRequest[] = dummyCatalog.map((item, index) => ({
  id: index + 1,
  request_code: "REQ-YANMAR-6HALN",
  vessel_name: "RITA 107",
  site_name: "Marunda",
  approval_stage: "MARINE_TECHNICAL",
  order_type: "REPEAT",
  variant_id: item.variants[0].id,
  new_item_name: null,
  contact_person: null,
  contact_phone: null,
  notes: "Machinery spare-part reference provided by the vessel team.",
  quantity: 1,
  needed_by: null,
  priority: "NORMAL",
  status: "PENDING",
  created_at: "2026-08-10T09:00:00+07:00",
  item_name: item.itemName,
  item_code: item.itemCode,
  brand: item.variants[0].brand,
  part_number: item.variants[0].partNumber,
  image_url: item.variants[0].imageUrl,
  dimensions: item.variants[0].dimensions,
  unit: item.variants[0].unit,
}));

function freshDummyData(): ShowcaseData {
  return JSON.parse(JSON.stringify({ version: 7, catalog: dummyCatalog, requests: dummyRequests })) as ShowcaseData;
}

function readShowcaseData(): ShowcaseData {
  const stored = window.localStorage.getItem(SHOWCASE_STORAGE_KEY);
  if (!stored) {
    const seeded = freshDummyData();
    window.localStorage.setItem(SHOWCASE_STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }
  const parsed = JSON.parse(stored) as ShowcaseData;
  if (parsed.version !== 7 || !Array.isArray(parsed.catalog) || !Array.isArray(parsed.requests)) {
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
  const isMachinery = payload.orderType === "REPEAT" && payload.itemKind === "MACHINERY";
  const repeatItemName = isMachinery ? variant?.item.itemName ?? "" : cleanLocalValue(payload.repeatItemName);
  if (payload.orderType === "REPEAT" && !repeatItemName) throw new Error("Select or enter the required item.");
  if (isMachinery && !variant) throw new Error("Select a verified machinery part.");
  const now = new Date();
  const id = Math.max(0, ...data.requests.map((entry) => entry.id)) + 1;
  const code = `PR-${now.toISOString().slice(2, 10).replaceAll("-", "")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const created: PurchaseRequest = {
    id,
    request_code: code,
    vessel_name: cleanLocalValue(payload.vesselName),
    site_name: cleanLocalValue(payload.siteName),
    approval_stage: "MECHANIC_OPERATIONAL",
    order_type: payload.orderType,
    variant_id: isMachinery ? Number(payload.variantId) : null,
    new_item_name: payload.orderType === "NEW" ? cleanLocalValue(payload.newItemName) : null,
    contact_person: payload.orderType === "NEW" ? cleanLocalValue(payload.contactPerson) : null,
    contact_phone: payload.orderType === "NEW" ? cleanLocalValue(payload.contactPhone) : null,
    notes: cleanLocalValue(payload.notes),
    quantity: Math.max(1, Number(payload.quantity) || 1),
    needed_by: cleanLocalValue(payload.neededBy) || null,
    priority: payload.priority === "URGENT" || payload.priority === "ROUTINE" || payload.priority === "PROJECT" ? payload.priority : "NORMAL",
    status: payload.orderType === "NEW" ? "COORDINATING" : "PENDING",
    created_at: now.toISOString(),
    item_name: payload.orderType === "REPEAT" ? repeatItemName : null,
    item_code: isMachinery ? variant?.item.itemCode ?? null : null,
    brand: isMachinery ? variant?.entry.brand ?? null : payload.itemKind === "SERVICE" ? "Work service" : payload.itemKind === "DECK" ? "Deck request" : null,
    part_number: isMachinery ? variant?.entry.partNumber ?? null : null,
    image_url: isMachinery ? variant?.entry.imageUrl ?? null : null,
    dimensions: isMachinery ? variant?.entry.dimensions ?? null : cleanLocalValue(payload.itemDetail) || null,
    unit: isMachinery ? variant?.entry.unit ?? "pcs" : payload.itemKind === "SERVICE" ? "job" : "unit",
  };
  data.requests.unshift(created);
  writeShowcaseData(data);
  return created;
}

function reviewAsMarineTechnical(ids: number[], approved: boolean) {
  const data = readShowcaseData();
  const targets = data.requests.filter((entry) => ids.includes(entry.id));
  if (targets.length !== ids.length) throw new Error("One or more request lines could not be found.");
  targets.forEach((entry) => {
    entry.approval_stage = approved ? "LOGISTICS_HO" : "REJECTED";
    entry.status = approved ? "PENDING" : "REJECTED";
  });
  writeShowcaseData(data);
  return targets;
}

const navItems: Array<{ id: View; label: string; mark: string }> = [
  { id: "overview", label: "Dashboard", mark: "⌂" },
  { id: "request", label: "New request", mark: "+" },
  { id: "catalog", label: "Parts catalog", mark: "▦" },
  { id: "approvals", label: "Technical approvals", mark: "✓" },
];

const priorityLabel: Record<PurchaseRequest["priority"], string> = {
  URGENT: "Urgent · 1 week",
  NORMAL: "Normal · 2–3 weeks",
  ROUTINE: "Routine · 4 weeks",
  PROJECT: "Request by Project",
};

const approvalStageLabel: Record<ApprovalStage, string> = {
  MECHANIC_OPERATIONAL: "Awaiting Mechanic / Operations",
  MARINE_TECHNICAL: "Awaiting Marine Technical",
  LOGISTICS_HO: "Awaiting Logistics HO",
  SITE_LOGISTICS: "With Site Logistics",
  DPM_READY: "Approved · DPM ready",
  REJECTED: "Rejected",
};

const workflowExamples: Array<{ code: string; vessel: string; site: string; summary: string; stage: ApprovalStage; priority: PurchaseRequest["priority"]; createdAt: string }> = [
  { code: "PR-260810-014", vessel: "RITA 106", site: "Marunda", summary: "Marine paint and deck consumables", stage: "MECHANIC_OPERATIONAL", priority: "NORMAL", createdAt: "2026-08-10T08:15:00+07:00" },
  { code: "PR-260809-009", vessel: "SPOB Karya 12", site: "Tanjung Priok", summary: "UT thickness measurement service", stage: "LOGISTICS_HO", priority: "URGENT", createdAt: "2026-08-09T14:20:00+07:00" },
  { code: "PR-260807-021", vessel: "TB Samudra 03", site: "Balikpapan", summary: "Mooring rope replacement", stage: "SITE_LOGISTICS", priority: "ROUTINE", createdAt: "2026-08-07T11:00:00+07:00" },
  { code: "PR-260805-006", vessel: "RITA 105", site: "Marunda", summary: "Main engine gasket requirement", stage: "DPM_READY", priority: "NORMAL", createdAt: "2026-08-05T09:40:00+07:00" },
];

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
    siteName: lines[0].site_name,
    priority: [...lines].sort((a, b) => ["URGENT", "NORMAL", "ROUTINE", "PROJECT"].indexOf(a.priority) - ["URGENT", "NORMAL", "ROUTINE", "PROJECT"].indexOf(b.priority))[0]?.priority ?? "NORMAL",
    status: groupStatus(lines),
    approvalStage: lines[0].approval_stage,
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

  const pendingCount = groupRequests(requests.filter((item) => item.approval_stage === "MARINE_TECHNICAL")).length;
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
              {item.id === "approvals" && pendingCount > 0 && <em>{pendingCount}</em>}
            </button>
          ))}
        </nav>

        <div className="sidebar-help">
          <span className="help-dot">↺</span>
          <div><strong>Showcase mode</strong><p>Data is stored in this browser</p><button type="button" onClick={resetDemo}>Reset demo data</button></div>
        </div>
        <div className="profile-card">
          <div className="avatar">AF</div>
          <div><strong>Adrian Farhan</strong><small>Management Trainee</small></div>
          <span>•••</span>
        </div>
      </aside>

      {mobileNav && <button className="nav-backdrop" aria-label="Close menu" onClick={() => setMobileNav(false)} />}

      <main className="main-area">
        <header className="topbar">
          <button className="menu-button" aria-label="Open menu" onClick={() => setMobileNav(true)}>☰</button>
          <div className="topbar-context"><div className="vessel-chip"><span className="online-dot" /> <small>Current workspace</small><strong>RITA 107</strong></div><span className="showcase-badge">LOCAL SHOWCASE</span></div>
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
          {!loading && !error && view === "approvals" && (
            <TechnicalApprovalsView requests={requests} onUpdated={async (message) => { await loadData(); announce(message); }} />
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
  const dashboardRequests: DashboardRequest[] = [
    ...groups.map((group) => ({ code: group.code, vessel: group.vesselName, site: group.siteName, summary: group.requests.length > 1 ? `${group.requests.length} Yanmar 6 HAL-N machinery parts` : group.requests[0].item_name ?? group.requests[0].new_item_name ?? "Vessel requirement", stage: group.approvalStage, priority: group.priority, createdAt: group.createdAt })),
    ...workflowExamples,
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const activeCount = dashboardRequests.filter((item) => !["DPM_READY", "REJECTED"].includes(item.stage)).length;
  const technicalCount = dashboardRequests.filter((item) => item.stage === "MARINE_TECHNICAL").length;
  const logisticsCount = dashboardRequests.filter((item) => item.stage === "LOGISTICS_HO" || item.stage === "SITE_LOGISTICS").length;
  const dpmCount = dashboardRequests.filter((item) => item.stage === "DPM_READY").length;
  return <>
    <PageHeading
      eyebrow="OPERATIONS OVERVIEW"
      title="Good morning, Adrian."
      copy="Track every vessel request from department signatures through Site Logistics and DPM preparation."
      action={<button type="button" className="primary-button" onClick={() => onNavigate("request")}><span>＋</span>New request</button>}
    />

    <section className="hero-panel">
      <div className="hero-copy"><span className="mini-label">MARINE TECHNICAL WORKSPACE</span><h2>See exactly whose signature is still required</h2><p>Every request moves from the vessel through Mechanic / Operations, Marine Technical, Logistics HO, and Site Logistics before a DPM is prepared.</p></div>
      <div className="hero-actions">
        <button type="button" onClick={() => onNavigate("approvals")}><span className="action-icon repeat">✓</span><div><strong>Review my approvals</strong><small>{technicalCount} requisition awaiting Marine Technical</small></div><b>→</b></button>
        <button type="button" onClick={() => onNavigate("request")}><span className="action-icon new">＋</span><div><strong>Create requirement</strong><small>Start a request from the vessel</small></div><b>→</b></button>
      </div>
    </section>

    <section className="stats-grid" aria-label="Request workflow statistics">
      <article><span className="stat-icon blue">▤</span><div><small>Active requisitions</small><strong>{activeCount}</strong><p>Across all approval stages</p></div></article>
      <article><span className="stat-icon amber">!</span><div><small>My technical approvals</small><strong>{technicalCount}</strong><p>Needs Adrian&apos;s review</p></div></article>
      <article><span className="stat-icon violet">⌁</span><div><small>With Logistics</small><strong>{logisticsCount}</strong><p>HO or Site Logistics</p></div></article>
      <article><span className="stat-icon green">✓</span><div><small>DPM ready</small><strong>{dpmCount}</strong><p>Approval chain complete</p></div></article>
    </section>

    <section className="split-layout">
      <div className="panel request-list-panel">
        <div className="panel-heading"><div><h3>Request status by vessel and site</h3><p>Current signer or completed outcome</p></div><button type="button" className="text-button" onClick={() => onNavigate("approvals")}>My approvals <span>→</span></button></div>
        {dashboardRequests.length === 0 ? <EmptyRequests onCreate={() => onNavigate("request")} /> : (
          <div className="request-list">
            {dashboardRequests.slice(0, 6).map((request) => <RequestRow key={request.code} request={request} />)}
          </div>
        )}
      </div>
      <div className="panel approval-route-panel">
        <div className="panel-heading"><div><h3>Approval route</h3><p>Standard PR signature sequence</p></div><button type="button" className="text-button" onClick={() => onNavigate("catalog")}>{catalog.length} catalog parts</button></div>
        <div className="approval-route">
          {["Vessel submission", "Mechanic / Operations", "Marine Technical", "Logistics HO", "Site Logistics · DPM"].map((step, index) => <div key={step} className={index === 2 ? "current-role" : ""}><span>{index + 1}</span><div><strong>{step}</strong><small>{index === 2 ? "Your approval responsibility" : index === 4 ? "DPM preparation" : "Signature and verification"}</small></div></div>)}
        </div>
      </div>
    </section>
  </>;
}

function EmptyRequests({ onCreate }: { onCreate: () => void }) {
  return <div className="empty-state"><span>▤</span><strong>No requests yet</strong><p>Your latest requests will appear here.</p><button onClick={onCreate}>Create the first request</button></div>;
}

function RequestRow({ request }: { request: DashboardRequest }) {
  return <article className="request-row">
    <div className={`request-type stage-${request.stage.toLowerCase()}`}>{request.stage === "DPM_READY" ? "✓" : request.stage === "REJECTED" ? "×" : "→"}</div>
    <div className="request-main"><strong>{request.summary}</strong><small>{request.code} · {request.vessel} · Site {request.site}</small></div>
    <div className="request-meta"><span className={`stage-badge stage-${request.stage.toLowerCase()}`}>{approvalStageLabel[request.stage]}</span><small>{priorityLabel[request.priority]} · {formatDate(request.createdAt)}</small></div>
  </article>;
}

function RequestForm({ catalog, onSubmitted }: { catalog: CatalogItem[]; onSubmitted: (message: string) => void }) {
  const [orderType, setOrderType] = useState<OrderType>("REPEAT");
  const [itemKind, setItemKind] = useState<ItemKind>("MACHINERY");
  const [deckItemName, setDeckItemName] = useState("Marine Paint");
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
      siteName: data.get("siteName"),
      orderType,
      itemKind,
      variantId: orderType === "REPEAT" && itemKind === "MACHINERY" ? variantId : null,
      repeatItemName: data.get("repeatItemName"),
      itemDetail: data.get("itemDetail"),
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
    <PageHeading eyebrow="PURCHASE REQUEST" title="Create a new request" copy="Enter the vessel requirement and start the department-signature workflow." />
    <form className="request-form" onSubmit={submit}>
      <section className="form-panel">
        <div className="section-heading"><span>1</span><div><h2>Select the order type</h2><p>The next steps will adapt to your selection.</p></div></div>
        <div className="order-type-grid" role="group" aria-label="Order type">
          <button type="button" aria-pressed={orderType === "REPEAT"} className={orderType === "REPEAT" ? "selected" : ""} onClick={() => setOrderType("REPEAT")}>
            <span className="radio-ring"><i /></span><div className="choice-icon">↻</div><strong>Repeat order</strong><p>Select a recurring service, deck requirement, or verified machinery part.</p><small>Faster process</small>
          </button>
          <button type="button" aria-pressed={orderType === "NEW"} className={orderType === "NEW" ? "selected" : ""} onClick={() => setOrderType("NEW")}>
            <span className="radio-ring"><i /></span><div className="choice-icon orange">＋</div><strong>New item</strong><p>The part is not yet available and requires specification coordination.</p><small>Coordination required</small>
          </button>
        </div>
      </section>

      <section className="form-panel">
        <div className="section-heading"><span>2</span><div><h2>{orderType === "REPEAT" ? "Select the requirement" : "New item details"}</h2><p>{orderType === "REPEAT" ? "Choose the item type first. Only machinery parts require a maker and part number." : "Provide enough information for Marine Technical to contact the vessel PIC."}</p></div></div>
        {orderType === "REPEAT" ? <div className="repeat-form-grid">
          <div className="fields-stack">
            <label>Item type<select value={itemKind} onChange={(event) => setItemKind(event.target.value as ItemKind)} required><option value="SERVICE">Work service</option><option value="DECK">Deck request</option><option value="MACHINERY">Machinery part</option></select></label>
            {itemKind === "SERVICE" && <>
              <label>Item name<select name="repeatItemName" defaultValue="UT Thickness Measurement" required><option>UT Thickness Measurement</option><option>Steel Renewal / Welding</option><option>Tank Cleaning & Inspection</option><option>Machinery Overhaul Service</option><option>Other Work Service</option></select></label>
              <label>Work scope / location<textarea name="itemDetail" rows={3} required placeholder="Example: UT measurement for port and starboard hull plating" /></label>
              <p className="field-note"><span>i</span> Service requests use a work scope and location—no maker or part number is needed.</p>
            </>}
            {itemKind === "DECK" && <>
              <label>Item name<select value={deckItemName} onChange={(event) => setDeckItemName(event.target.value)} required><option>Marine Paint</option><option>Mooring Rope</option><option>Deck Consumables</option><option>Safety Signage</option><option>Other Deck Requirement</option></select></label>
              {deckItemName === "Other Deck Requirement" ? <label>Other deck item<input name="repeatItemName" required autoFocus placeholder="Enter the required deck item" /></label> : <input type="hidden" name="repeatItemName" value={deckItemName} />}
              <label>Color / specification<input name="itemDetail" required placeholder="Example: International Red, 20-litre pail" /></label>
              <p className="field-note"><span>i</span> Deck requests focus on color, grade, size, packaging, and required quantity.</p>
            </>}
            {itemKind === "MACHINERY" && <>
              <label>Item name<select value={itemId} onChange={(event) => changeItem(event.target.value)} required>{catalog.map((item) => <option key={item.id} value={item.id}>{item.itemName}</option>)}</select></label>
              <label>Maker & part number<select value={variantId} onChange={(event) => setVariantId(Number(event.target.value))} required>{selectedItem?.variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.brand} — {variant.partNumber}</option>)}</select></label>
              <p className="field-note"><span>i</span> Confirm the engine type, photo, maker, and part number before submitting.</p>
            </>}
          </div>
          {itemKind === "MACHINERY" && selectedVariant && <article className="variant-preview">
            <div className="preview-image" style={{ backgroundImage: `url(${selectedVariant.imageUrl})` }}><span>Reference photo</span></div>
            <div className="preview-copy"><small>{selectedItem?.itemCode}</small><h3>{selectedItem?.itemName}</h3><div><span>Maker<strong>{selectedVariant.brand}</strong></span><span>Part number<strong>{selectedVariant.partNumber}</strong></span><span>Application<strong>{selectedVariant.dimensions}</strong></span><span>Unit<strong>{selectedVariant.unit}</strong></span></div><p>✓ Specifications verified by Marine Technical</p></div>
          </article>}
          {itemKind === "SERVICE" && <article className="requirement-preview service-preview"><span className="requirement-preview-icon">UT</span><div><small>WORK SERVICE</small><h3>Scope-driven requirement</h3><p>Marine Technical will review the work location, vessel schedule, service scope, and required report or certificate.</p><ul><li>No maker required</li><li>No part number required</li><li>Quantity is recorded as jobs</li></ul></div></article>}
          {itemKind === "DECK" && <article className="requirement-preview deck-preview"><span className="requirement-preview-icon">DE</span><div><small>DECK REQUEST</small><h3>Specification-driven supply</h3><p>Describe the practical requirement using color, material grade, size, packaging, or other visible specifications.</p><ul><li>No part number required</li><li>Color and size are prioritized</li><li>Quantity remains mandatory</li></ul></div></article>}
        </div> : <div className="new-item-grid">
          <label className="full-field">Item name / description<input name="newItemName" required placeholder="Example: Main Engine Sea Water Pump" /></label>
          <label>Vessel PIC<input name="contactPerson" required placeholder="Chief Engineer / First Engineer" /></label>
          <label>Phone / WhatsApp<input name="contactPhone" required placeholder="Example: +62 812 3456 7890" /></label>
          <div className="coordination-note full-field"><span>☎</span><div><strong>Marine Technical will contact the PIC</strong><p>Prepare item photos, the nameplate, and dimensions to speed up part-number validation.</p></div></div>
        </div>}
      </section>

      <section className="form-panel">
        <div className="section-heading"><span>3</span><div><h2>Requirement details</h2><p>Set the quantity, required date, and priority.</p></div></div>
        <div className="details-grid">
          <label>Vessel name<input name="vesselName" defaultValue="RITA 107" required /></label>
          <label>Site / operating location<input name="siteName" defaultValue="Marunda" required /></label>
          <label>{orderType === "REPEAT" && itemKind === "SERVICE" ? "Number of jobs" : "Quantity"}<input name="quantity" type="number" min="1" defaultValue="1" required /></label>
          <label>Required date<input name="neededBy" type="date" min={todayForInput()} defaultValue={todayForInput(7)} /></label>
          <label>Priority / target lead time<select name="priority" defaultValue="NORMAL"><option value="URGENT">Urgent — 1 week</option><option value="NORMAL">Normal — 2–3 weeks</option><option value="ROUTINE">Routine — 4 weeks</option><option value="PROJECT">Request by Project</option></select></label>
          <label className="full-field">Additional notes<textarea name="notes" rows={4} placeholder="Add the installation location, fault symptoms, or other important information…" /></label>
        </div>
      </section>
      {formError && <div className="form-error" role="alert">! {formError}</div>}
      <div className="form-submit"><p><span>✓</span> Submission starts with the Mechanic / Operations signature.</p><button className="primary-button" disabled={submitting}>{submitting ? "Submitting…" : "Submit request"}<span>→</span></button></div>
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
          <thead><tr><th scope="col">Part</th><th scope="col">Maker</th><th scope="col">Part / standard no.</th><th scope="col">Application / dimensions</th><th scope="col">Unit</th><th scope="col"><span className="sr-only">Verification</span></th></tr></thead>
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

function TechnicalApprovalsView({ requests, onUpdated }: { requests: PurchaseRequest[]; onUpdated: (message: string) => void }) {
  const [filter, setFilter] = useState("MY_REVIEW");
  const [busyGroup, setBusyGroup] = useState<string | null>(null);
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const visible = requests.filter((item) => filter === "ALL" || (filter === "MY_REVIEW" ? item.approval_stage === "MARINE_TECHNICAL" : filter === "FORWARDED" ? ["LOGISTICS_HO", "SITE_LOGISTICS", "DPM_READY"].includes(item.approval_stage) : item.approval_stage === "REJECTED"));
  const visibleGroups = groupRequests(visible);

  async function reviewGroup(code: string, ids: number[], approved: boolean) {
    setBusyGroup(code);
    setActionError("");
    try {
      reviewAsMarineTechnical(ids, approved);
      onUpdated(approved ? `${code} was approved by Marine Technical and forwarded to Logistics HO.` : `${code} was rejected by Marine Technical.`);
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : "Unable to update the requisition.");
    } finally {
      setBusyGroup(null);
    }
  }

  return <>
    <PageHeading eyebrow="MARINE TECHNICAL" title="Technical approval queue" copy="These are the requisitions currently waiting for your technical review. Approval forwards the request to Logistics HO." action={<div className="queue-summary"><span><i className="amber-dot" />{groupRequests(requests.filter((x) => x.approval_stage === "MARINE_TECHNICAL")).length} need my review</span><span><i className="blue-dot" />{groupRequests(requests.filter((x) => ["LOGISTICS_HO", "SITE_LOGISTICS", "DPM_READY"].includes(x.approval_stage))).length} forwarded</span></div>} />
    <div className="role-context"><span>AF</span><div><strong>Reviewing as Adrian Farhan</strong><small>Marine Technical · Management Trainee</small></div><p>Only requests at the Marine Technical signature stage can be approved here.</p></div>
    <div className="filter-tabs" role="tablist" aria-label="Filter technical approval queue">{[["MY_REVIEW", "Needs my review"], ["FORWARDED", "Approved by me"], ["REJECTED", "Rejected"], ["ALL", "All technical records"]].map(([value, label]) => <button type="button" role="tab" aria-selected={filter === value} key={value} className={filter === value ? "active" : ""} onClick={() => setFilter(value)}>{label}</button>)}</div>
    <div className="technical-approval-list">
      {actionError && <div className="form-error" role="alert">! {actionError}</div>}
      {visibleGroups.map((group) => group.requests.length > 1 ? <BulkRequestCard
        key={group.code}
        group={group}
        expanded={expandedGroup === group.code}
        busy={busyGroup === group.code}
        onToggle={() => setExpandedGroup(expandedGroup === group.code ? null : group.code)}
        onReview={(ids, approved) => reviewGroup(group.code, ids, approved)}
      /> : <SingleRequestCard
        key={group.code}
        request={group.requests[0]}
        busy={busyGroup === group.code}
        onReview={(approved) => reviewGroup(group.code, [group.requests[0].id], approved)}
      />)}
      {visibleGroups.length === 0 && <div className="empty-state purchase-empty"><span>✓</span><strong>No technical review required</strong><p>There are no requisitions in this view.</p></div>}
    </div>
  </>;
}

function BulkRequestCard({ group, expanded, busy, onToggle, onReview }: { group: RequestGroup; expanded: boolean; busy: boolean; onToggle: () => void; onReview: (ids: number[], approved: boolean) => void }) {
  const shown = expanded ? group.requests : group.requests.slice(0, 6);
  const reviewIds = group.requests.map((item) => item.id);
  const totalQuantity = group.requests.reduce((sum, item) => sum + item.quantity, 0);
  return <article className="purchase-ticket bulk-ticket">
    <div className="ticket-head"><div><span className={`stage-badge stage-${group.approvalStage.toLowerCase()}`}>{approvalStageLabel[group.approvalStage]}</span><span className={`priority-badge priority-${group.priority.toLowerCase()}`}>{priorityLabel[group.priority]}</span><small>{group.code}</small></div><time>{formatDate(group.createdAt)}</time></div>
    <div className="batch-overview">
      <div className="batch-icon">▤</div>
      <div><p>MACHINERY PARTS · YANMAR 6 HAL-N</p><h2>Verified engine-parts requisition</h2><span>{group.requests.length} line items · {totalQuantity} total units · {group.vesselName} · Site {group.siteName}</span></div>
      <div className="batch-source"><small>Technical reviewer</small><strong>Adrian Farhan</strong></div>
    </div>
    <ApprovalProgress stage={group.approvalStage} />
    <div className="batch-table-wrap">
      <table className="batch-table">
        <thead><tr><th scope="col">Line</th><th scope="col">Item</th><th scope="col">Maker</th><th scope="col">Part / standard no.</th><th scope="col">Qty</th><th scope="col">Workflow</th></tr></thead>
        <tbody>{shown.map((request, index) => <tr key={request.id}>
          <td>{index + 1}</td><td><strong>{request.item_name}</strong><small>{request.dimensions}</small></td><td>{request.brand}</td><td><code>{request.part_number}</code></td><td>{request.quantity} {request.unit ?? "pcs"}</td><td><span className={`stage-badge stage-${request.approval_stage.toLowerCase()}`}>{approvalStageLabel[request.approval_stage]}</span></td>
        </tr>)}</tbody>
      </table>
    </div>
    {group.requests.length > 6 && <button type="button" className="show-lines-button" onClick={onToggle}>{expanded ? "Show fewer lines" : `Show all ${group.requests.length} lines`}<span>{expanded ? "↑" : "↓"}</span></button>}
    {group.approvalStage === "MARINE_TECHNICAL" && <div className="ticket-actions batch-actions"><p>Technical approval applies to the complete requisition and forwards it to Logistics HO.</p><button type="button" className="reject-button" disabled={busy} onClick={() => onReview(reviewIds, false)}>Reject requisition</button><button type="button" className="primary-button" disabled={busy} onClick={() => onReview(reviewIds, true)}>{busy ? "Processing…" : `Technical approve ${reviewIds.length} lines`}<span>→</span></button></div>}
  </article>;
}

function SingleRequestCard({ request, busy, onReview }: { request: PurchaseRequest; busy: boolean; onReview: (approved: boolean) => void }) {
  return <article className="purchase-ticket">
    <div className="ticket-head"><div><span className={`stage-badge stage-${request.approval_stage.toLowerCase()}`}>{approvalStageLabel[request.approval_stage]}</span><span className={`priority-badge priority-${request.priority.toLowerCase()}`}>{priorityLabel[request.priority]}</span><small>{request.request_code}</small></div><time>{formatDate(request.created_at)}</time></div>
    <ApprovalProgress stage={request.approval_stage} />
    <div className="ticket-content">
      <div className={`ticket-visual ${request.order_type.toLowerCase()}`} style={request.image_url ? { backgroundImage: `url(${request.image_url})` } : undefined}><span>{request.order_type === "NEW" ? "+" : "↻"}</span></div>
      <div className="ticket-main"><p>{request.order_type === "NEW" ? "NEW ITEM" : request.part_number ? "MACHINERY PART" : request.brand?.toUpperCase() ?? "KNOWN REQUIREMENT"}</p><h2>{request.order_type === "NEW" ? request.new_item_name : request.item_name}</h2>{request.order_type === "REPEAT" ? request.part_number ? <div className="ticket-spec"><span>{request.brand}</span><strong>{request.part_number}</strong><small>{request.dimensions}</small></div> : <div className="requirement-spec"><strong>{request.dimensions || "Specification not provided"}</strong><small>No maker or part number required</small></div> : <div className="pic-contact"><span>☎</span><div><small>Coordination PIC</small><strong>{request.contact_person} · {request.contact_phone}</strong></div></div>}<p className="ticket-note">{request.notes || "No additional notes."}</p></div>
      <dl className="ticket-details"><div><dt>Vessel</dt><dd>{request.vessel_name}</dd></div><div><dt>Site</dt><dd>{request.site_name}</dd></div><div><dt>Quantity</dt><dd>{request.quantity} {request.unit ?? "pcs"}</dd></div><div><dt>Priority</dt><dd>{priorityLabel[request.priority]}</dd></div><div><dt>Required</dt><dd>{request.needed_by ? formatDate(request.needed_by) : "Not specified"}</dd></div></dl>
    </div>
    <div className="ticket-actions">
      {request.approval_stage === "MARINE_TECHNICAL" && <><button type="button" className="reject-button" disabled={busy} onClick={() => onReview(false)}>Reject</button><button type="button" className="primary-button" disabled={busy} onClick={() => onReview(true)}>{busy ? "Processing…" : "Technical approve"}<span>→</span></button></>}
    </div>
  </article>;
}

function ApprovalProgress({ stage }: { stage: ApprovalStage }) {
  const steps: Array<{ key: ApprovalStage; label: string }> = [
    { key: "MECHANIC_OPERATIONAL", label: "Mechanic / Ops" },
    { key: "MARINE_TECHNICAL", label: "Marine Technical" },
    { key: "LOGISTICS_HO", label: "Logistics HO" },
    { key: "SITE_LOGISTICS", label: "Site Logistics" },
    { key: "DPM_READY", label: "DPM ready" },
  ];
  const currentIndex = stage === "REJECTED" ? -1 : steps.findIndex((item) => item.key === stage);
  return <div className={`approval-progress ${stage === "REJECTED" ? "is-rejected" : ""}`} aria-label={`Approval progress: ${approvalStageLabel[stage]}`}>
    {steps.map((step, index) => <div key={step.key} className={index < currentIndex ? "complete" : index === currentIndex ? "current" : ""}><span>{index < currentIndex ? "✓" : index + 1}</span><small>{step.label}</small></div>)}
  </div>;
}
