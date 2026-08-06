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
};

type View = "overview" | "request" | "catalog" | "purchasing";
type OrderType = "NEW" | "REPEAT";

const navItems: Array<{ id: View; label: string; mark: string }> = [
  { id: "overview", label: "Ringkasan", mark: "⌂" },
  { id: "request", label: "Buat Permintaan", mark: "+" },
  { id: "catalog", label: "Katalog Master", mark: "▦" },
  { id: "purchasing", label: "Meja Purchasing", mark: "✓" },
];

const statusLabel = {
  PENDING: "Menunggu",
  COORDINATING: "Koordinasi",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));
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
      const [catalogResponse, requestResponse] = await Promise.all([
        fetch("/api/catalog", { cache: "no-store" }),
        fetch("/api/requests", { cache: "no-store" }),
      ]);
      const catalogData = await catalogResponse.json();
      const requestData = await requestResponse.json();
      if (!catalogResponse.ok) throw new Error(catalogData.error);
      if (!requestResponse.ok) throw new Error(requestData.error);
      setCatalog(catalogData.items);
      setRequests(requestData.requests);
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Data belum dapat dimuat.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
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

  const pendingCount = requests.filter((item) => item.status === "PENDING").length;
  const coordinatingCount = requests.filter((item) => item.status === "COORDINATING").length;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "is-open" : ""}`}>
        <div className="brand" aria-label="Nautica Procure">
          <div className="brand-mark"><span>NP</span></div>
          <div><strong>Nautica</strong><small>Procure</small></div>
        </div>

        <nav aria-label="Navigasi utama">
          <p className="nav-eyebrow">WORKSPACE</p>
          {navItems.map((item) => (
            <button key={item.id} className={`nav-button ${view === item.id ? "active" : ""}`} onClick={() => navigate(item.id)}>
              <span className="nav-mark">{item.mark}</span>
              <span>{item.label}</span>
              {item.id === "purchasing" && pendingCount > 0 && <em>{pendingCount}</em>}
            </button>
          ))}
        </nav>

        <div className="sidebar-help">
          <span className="help-dot">?</span>
          <div><strong>Butuh bantuan?</strong><p>Hubungi Purchasing Office</p></div>
        </div>
        <div className="profile-card">
          <div className="avatar">AR</div>
          <div><strong>Andi Rahmat</strong><small>Chief Engineer</small></div>
          <span>•••</span>
        </div>
      </aside>

      {mobileNav && <button className="nav-backdrop" aria-label="Tutup menu" onClick={() => setMobileNav(false)} />}

      <main className="main-area">
        <header className="topbar">
          <button className="menu-button" aria-label="Buka menu" onClick={() => setMobileNav(true)}>☰</button>
          <div className="vessel-chip"><span className="online-dot" /> <small>Kapal aktif</small><strong>KM Bahari 01</strong></div>
          <div className="top-actions">
            <button className="icon-button" aria-label="Notifikasi">♢<span /></button>
            <div className="sync-state"><span>✓</span><div><small>Sinkronisasi terakhir</small><strong>Baru saja</strong></div></div>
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
      {toast && <div className="toast" role="status"><span>✓</span>{toast}</div>}
    </div>
  );
}

function LoadingState() {
  return <div className="loading-state"><div className="loader" /><strong>Menyiapkan ruang kerja</strong><p>Memuat katalog dan permintaan terbaru…</p></div>;
}

function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return <div className="error-state"><span>!</span><h2>Data belum dapat dimuat</h2><p>{message}</p><button className="primary-button" onClick={retry}>Coba lagi</button></div>;
}

function PageHeading({ eyebrow, title, copy, action }: { eyebrow?: string; title: string; copy: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1><p>{copy}</p></div>{action}</div>;
}

function Overview({ requests, catalog, onNavigate }: { requests: PurchaseRequest[]; catalog: CatalogItem[]; onNavigate: (view: View) => void }) {
  const openRequests = requests.filter((item) => item.status === "PENDING" || item.status === "COORDINATING");
  const approved = requests.filter((item) => item.status === "APPROVED").length;
  return <>
    <PageHeading
      eyebrow="KAMIS, 06 AGUSTUS 2026"
      title="Selamat datang kembali, Andi."
      copy="Semua kebutuhan teknis kapal, terpantau dari satu tempat."
      action={<button className="primary-button" onClick={() => onNavigate("request")}><span>＋</span>Buat permintaan</button>}
    />

    <section className="hero-panel">
      <div className="hero-copy"><span className="mini-label">QUICK ACTION</span><h2>Apa yang kapal butuhkan hari ini?</h2><p>Pilih barang terverifikasi dari katalog atau mulai koordinasi untuk part baru.</p></div>
      <div className="hero-actions">
        <button onClick={() => onNavigate("request")}><span className="action-icon repeat">↻</span><div><strong>Repeat order</strong><small>Pilih part terverifikasi</small></div><b>→</b></button>
        <button onClick={() => onNavigate("request")}><span className="action-icon new">＋</span><div><strong>Barang baru</strong><small>Koordinasikan spesifikasi</small></div><b>→</b></button>
      </div>
    </section>

    <section className="stats-grid" aria-label="Statistik procurement">
      <article><span className="stat-icon blue">▤</span><div><small>Permintaan aktif</small><strong>{openRequests.length}</strong><p><i>●</i> Perlu dipantau</p></div></article>
      <article><span className="stat-icon amber">◌</span><div><small>Dalam koordinasi</small><strong>{requests.filter((x) => x.status === "COORDINATING").length}</strong><p>Menunggu konfirmasi specs</p></div></article>
      <article><span className="stat-icon green">✓</span><div><small>Disetujui bulan ini</small><strong>{approved}</strong><p>Siap diproses ke PO</p></div></article>
      <article><span className="stat-icon violet">▦</span><div><small>Part terverifikasi</small><strong>{catalog.reduce((sum, item) => sum + item.variants.length, 0)}</strong><p>Dalam katalog master</p></div></article>
    </section>

    <section className="split-layout">
      <div className="panel request-list-panel">
        <div className="panel-heading"><div><h3>Permintaan terbaru</h3><p>Update aktivitas pengadaan kapal</p></div><button className="text-button" onClick={() => onNavigate("purchasing")}>Lihat semua <span>→</span></button></div>
        {requests.length === 0 ? <EmptyRequests onCreate={() => onNavigate("request")} /> : (
          <div className="request-list">
            {requests.slice(0, 4).map((request) => <RequestRow key={request.id} request={request} />)}
          </div>
        )}
      </div>
      <div className="panel catalog-spotlight">
        <div className="panel-heading"><div><h3>Katalog populer</h3><p>Part yang sering diminta</p></div><button className="text-button" onClick={() => onNavigate("catalog")}>Buka katalog</button></div>
        <div className="spotlight-stack">
          {catalog.slice(0, 3).map((item, index) => <article key={item.id}>
            <div className={`part-thumb tone-${index}`} style={{ backgroundImage: `url(${item.variants[0]?.imageUrl})` }}><span>{item.itemCode}</span></div>
            <div><strong>{item.itemName}</strong><small>{item.variants.length} spesifikasi tersedia</small></div><span>›</span>
          </article>)}
        </div>
      </div>
    </section>
  </>;
}

function EmptyRequests({ onCreate }: { onCreate: () => void }) {
  return <div className="empty-state"><span>▤</span><strong>Belum ada permintaan</strong><p>Permintaan terbaru akan muncul di sini.</p><button onClick={onCreate}>Buat permintaan pertama</button></div>;
}

function RequestRow({ request }: { request: PurchaseRequest }) {
  const title = request.order_type === "NEW" ? request.new_item_name : request.item_name;
  return <article className="request-row">
    <div className={`request-type ${request.order_type === "NEW" ? "new" : "repeat"}`}>{request.order_type === "NEW" ? "+" : "↻"}</div>
    <div className="request-main"><strong>{title}</strong><small>{request.request_code} · {request.vessel_name}</small></div>
    <div className="request-meta"><span className={`status ${request.status.toLowerCase()}`}>{statusLabel[request.status]}</span><small>{formatDate(request.created_at)}</small></div>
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
      const response = await fetch("/api/requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      onSubmitted(`Permintaan ${result.request.request_code} berhasil dikirim.`);
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : "Permintaan gagal dikirim.");
    } finally {
      setSubmitting(false);
    }
  }

  return <>
    <PageHeading eyebrow="PERMINTAAN BARANG" title="Buat permintaan baru" copy="Lengkapi kebutuhan kapal. Purchasing akan menerima tiket secara otomatis." />
    <form className="request-form" onSubmit={submit}>
      <section className="form-panel">
        <div className="section-heading"><span>1</span><div><h2>Pilih tipe pemesanan</h2><p>Alur berikutnya akan menyesuaikan dengan pilihan Anda.</p></div></div>
        <div className="order-type-grid">
          <button type="button" className={orderType === "REPEAT" ? "selected" : ""} onClick={() => setOrderType("REPEAT")}>
            <span className="radio-ring"><i /></span><div className="choice-icon">↻</div><strong>Repeat order</strong><p>Part sudah tersedia dan terverifikasi di katalog master.</p><small>Proses lebih cepat</small>
          </button>
          <button type="button" className={orderType === "NEW" ? "selected" : ""} onClick={() => setOrderType("NEW")}>
            <span className="radio-ring"><i /></span><div className="choice-icon orange">＋</div><strong>Barang baru</strong><p>Part belum tersedia dan membutuhkan koordinasi spesifikasi.</p><small>Butuh koordinasi</small>
          </button>
        </div>
      </section>

      <section className="form-panel">
        <div className="section-heading"><span>2</span><div><h2>{orderType === "REPEAT" ? "Pilih part dari katalog" : "Detail barang baru"}</h2><p>{orderType === "REPEAT" ? "Pastikan foto, part number, dan dimensi sesuai." : "Berikan informasi awal agar purchasing dapat menghubungi PIC."}</p></div></div>
        {orderType === "REPEAT" ? <div className="repeat-form-grid">
          <div className="fields-stack">
            <label>Nama barang<select value={itemId} onChange={(event) => changeItem(event.target.value)} required>{catalog.map((item) => <option key={item.id} value={item.id}>{item.itemName}</option>)}</select></label>
            <label>Merk & part number<select value={variantId} onChange={(event) => setVariantId(Number(event.target.value))} required>{selectedItem?.variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.brand} — {variant.partNumber}</option>)}</select></label>
            <p className="field-note"><span>i</span> Hanya part terverifikasi yang dapat dipilih untuk repeat order.</p>
          </div>
          {selectedVariant && <article className="variant-preview">
            <div className="preview-image" style={{ backgroundImage: `url(${selectedVariant.imageUrl})` }}><span>Foto referensi</span></div>
            <div className="preview-copy"><small>{selectedItem?.itemCode}</small><h3>{selectedItem?.itemName}</h3><div><span>Merk<strong>{selectedVariant.brand}</strong></span><span>Part number<strong>{selectedVariant.partNumber}</strong></span><span>Dimensi<strong>{selectedVariant.dimensions}</strong></span><span>Unit<strong>{selectedVariant.unit}</strong></span></div><p>✓ Spesifikasi terverifikasi purchasing</p></div>
          </article>}
        </div> : <div className="new-item-grid">
          <label className="full-field">Nama / deskripsi barang<input name="newItemName" required placeholder="Contoh: Sea Water Pump Main Engine" /></label>
          <label>Nama PIC kapal<input name="contactPerson" required placeholder="Nama KKM / Masinis 1" /></label>
          <label>No. HP / WhatsApp<input name="contactPhone" required placeholder="Contoh: +62 812 3456 7890" /></label>
          <div className="coordination-note full-field"><span>☎</span><div><strong>Purchasing akan menghubungi PIC</strong><p>Siapkan foto barang, nameplate, serta ukuran untuk mempercepat validasi part number.</p></div></div>
        </div>}
      </section>

      <section className="form-panel">
        <div className="section-heading"><span>3</span><div><h2>Detail kebutuhan</h2><p>Tentukan jumlah, tanggal dibutuhkan, dan tingkat urgensi.</p></div></div>
        <div className="details-grid">
          <label>Nama kapal / site<input name="vesselName" defaultValue="KM Bahari 01" required /></label>
          <label>Jumlah<input name="quantity" type="number" min="1" defaultValue="1" required /></label>
          <label>Tanggal dibutuhkan<input name="neededBy" type="date" min={todayForInput()} defaultValue={todayForInput(7)} /></label>
          <label>Prioritas<select name="priority" defaultValue="NORMAL"><option value="NORMAL">Normal</option><option value="URGENT">Urgent — operasional terhambat</option></select></label>
          <label className="full-field">Catatan tambahan<textarea name="notes" rows={4} placeholder="Tambahkan lokasi penggunaan, gejala kerusakan, atau informasi penting lainnya…" /></label>
        </div>
      </section>
      {formError && <div className="form-error">! {formError}</div>}
      <div className="form-submit"><p><span>✓</span> Data dapat ditinjau kembali oleh Purchasing Office.</p><button className="primary-button" disabled={submitting}>{submitting ? "Mengirim…" : "Kirim permintaan"}<span>→</span></button></div>
    </form>
  </>;
}

function CatalogView({ catalog }: { catalog: CatalogItem[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Semua kategori");
  const categories = ["Semua kategori", ...Array.from(new Set(catalog.map((item) => item.category)))];
  const filtered = useMemo(() => catalog.filter((item) => {
    const matchesQuery = `${item.itemName} ${item.itemCode} ${item.variants.map((v) => `${v.brand} ${v.partNumber}`).join(" ")}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (category === "Semua kategori" || item.category === category);
  }), [catalog, query, category]);
  return <>
    <PageHeading eyebrow="MASTER DATA" title="Katalog part terverifikasi" copy="Satu referensi spesifikasi untuk mencegah salah pengadaan." action={<div className="catalog-count"><strong>{catalog.reduce((sum, x) => sum + x.variants.length, 0)}</strong><span>Part terverifikasi</span></div>} />
    <div className="catalog-toolbar"><label className="search-field"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama, merk, atau part number…" /></label><select value={category} onChange={(e) => setCategory(e.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select></div>
    <div className="catalog-grid">
      {filtered.flatMap((item, itemIndex) => item.variants.map((variant) => <article className="catalog-card" key={variant.id}>
        <div className="catalog-image" style={{ backgroundImage: `url(${variant.imageUrl})` }}><span>{item.itemCode}</span><em>✓ Terverifikasi</em></div>
        <div className="catalog-card-copy"><p>{item.category}</p><h2>{item.itemName}</h2><div className="brand-line"><strong>{variant.brand}</strong><span>{variant.partNumber}</span></div><dl><div><dt>Dimensi</dt><dd>{variant.dimensions}</dd></div><div><dt>Spesifikasi</dt><dd>{variant.specifications}</dd></div></dl></div>
      </article>))}
    </div>
    {filtered.length === 0 && <div className="empty-state catalog-empty"><span>⌕</span><strong>Part tidak ditemukan</strong><p>Coba kata kunci atau kategori lain.</p></div>}
  </>;
}

function PurchasingView({ requests, onUpdated }: { requests: PurchaseRequest[]; onUpdated: (message: string) => void }) {
  const [filter, setFilter] = useState("ACTIVE");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [convertId, setConvertId] = useState<number | null>(null);
  const [actionError, setActionError] = useState("");
  const visible = requests.filter((item) => filter === "ALL" || (filter === "ACTIVE" ? ["PENDING", "COORDINATING"].includes(item.status) : item.status === filter));

  async function updateStatus(id: number, status: string) {
    setBusyId(id);
    setActionError("");
    try {
      const response = await fetch("/api/requests", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      onUpdated(`Status ${result.request.request_code} berhasil diperbarui.`);
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : "Status gagal diperbarui.");
    } finally {
      setBusyId(null);
    }
  }

  return <>
    <PageHeading eyebrow="PURCHASING OFFICE" title="Antrean permintaan" copy="Validasi spesifikasi dan teruskan part yang tepat ke proses PO." action={<div className="queue-summary"><span><i className="amber-dot" />{requests.filter((x) => x.status === "COORDINATING").length} koordinasi</span><span><i className="blue-dot" />{requests.filter((x) => x.status === "PENDING").length} menunggu</span></div>} />
    <div className="filter-tabs">{[["ACTIVE", "Aktif"], ["PENDING", "Menunggu"], ["COORDINATING", "Koordinasi"], ["APPROVED", "Disetujui"], ["ALL", "Semua"]].map(([value, label]) => <button key={value} className={filter === value ? "active" : ""} onClick={() => setFilter(value)}>{label}</button>)}</div>
    <div className="purchasing-list">
      {actionError && <div className="form-error">! {actionError}</div>}
      {visible.map((request) => <article className="purchase-ticket" key={request.id}>
        <div className="ticket-head"><div><span className={`status ${request.status.toLowerCase()}`}>{statusLabel[request.status]}</span>{request.priority === "URGENT" && <span className="urgent-badge">Urgent</span>}<small>{request.request_code}</small></div><time>{formatDate(request.created_at)}</time></div>
        <div className="ticket-content">
          <div className={`ticket-visual ${request.order_type.toLowerCase()}`} style={request.image_url ? { backgroundImage: `url(${request.image_url})` } : undefined}><span>{request.order_type === "NEW" ? "+" : "↻"}</span></div>
          <div className="ticket-main"><p>{request.order_type === "NEW" ? "BARANG BARU" : "REPEAT ORDER"}</p><h2>{request.order_type === "NEW" ? request.new_item_name : request.item_name}</h2>{request.order_type === "REPEAT" ? <div className="ticket-spec"><span>{request.brand}</span><strong>{request.part_number}</strong><small>{request.dimensions}</small></div> : <div className="pic-contact"><span>☎</span><div><small>PIC koordinasi</small><strong>{request.contact_person} · {request.contact_phone}</strong></div></div>}<p className="ticket-note">{request.notes || "Tidak ada catatan tambahan."}</p></div>
          <dl className="ticket-details"><div><dt>Kapal / Site</dt><dd>{request.vessel_name}</dd></div><div><dt>Jumlah</dt><dd>{request.quantity} pcs</dd></div><div><dt>Dibutuhkan</dt><dd>{request.needed_by ? formatDate(request.needed_by) : "—"}</dd></div></dl>
        </div>
        <div className="ticket-actions">
          {request.status !== "REJECTED" && request.status !== "APPROVED" && <button className="reject-button" disabled={busyId === request.id} onClick={() => updateStatus(request.id, "REJECTED")}>Tolak</button>}
          {request.order_type === "NEW" && request.status === "COORDINATING" && <button className="secondary-button" disabled={busyId === request.id} onClick={() => setConvertId(convertId === request.id ? null : request.id)}>{convertId === request.id ? "Tutup form" : "Lengkapi spesifikasi"}</button>}
          {request.status === "PENDING" && <button className="primary-button" disabled={busyId === request.id} onClick={() => updateStatus(request.id, "APPROVED")}>{busyId === request.id ? "Memproses…" : "Setujui & teruskan ke PO"}<span>→</span></button>}
        </div>
        {convertId === request.id && <ConversionForm request={request} onCancel={() => setConvertId(null)} onConverted={() => { setConvertId(null); onUpdated(`${request.new_item_name} sudah masuk Katalog Master dan siap ditinjau untuk PO.`); }} />}
      </article>)}
      {visible.length === 0 && <div className="empty-state purchase-empty"><span>✓</span><strong>Antrean ini sudah bersih</strong><p>Tidak ada permintaan dengan status tersebut.</p></div>}
    </div>
  </>;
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
      const response = await fetch("/api/requests/convert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      onConverted();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Spesifikasi gagal disimpan.");
    } finally {
      setSubmitting(false);
    }
  }

  return <form className="conversion-form" onSubmit={submit}>
    <div className="conversion-heading"><div><span>✓</span><h3>Hasil koordinasi spesifikasi</h3></div><p>Data ini akan menjadi varian baru di Katalog Master dan dapat dipakai untuk repeat order berikutnya.</p></div>
    <div className="conversion-grid">
      <label>Kategori<select name="category" defaultValue="Engine & Propulsion" required><option>Engine & Propulsion</option><option>Fuel System</option><option>Electrical</option><option>Deck Machinery</option><option>Safety Equipment</option><option>Consumables</option></select></label>
      <label>Merk<input name="brand" required placeholder="Contoh: Yanmar" /></label>
      <label>Part number<input name="partNumber" required placeholder="Contoh: 119810-35150" /></label>
      <label>Dimensi<input name="dimensions" required placeholder="Contoh: 230 × Ø 110 mm" /></label>
      <label className="full-field">Spesifikasi teknis<textarea name="specifications" rows={3} placeholder="Material, kapasitas, jumlah blade, tipe koneksi, atau detail teknis lain…" /></label>
      <label className="full-field">URL foto referensi <small>Opsional — foto standar akan dipakai jika kosong</small><input name="imageUrl" type="url" placeholder="https://…" /></label>
    </div>
    {error && <div className="form-error">! {error}</div>}
    <div className="conversion-actions"><button type="button" className="reject-button" onClick={onCancel}>Batal</button><button className="primary-button" disabled={submitting}>{submitting ? "Menyimpan…" : "Simpan ke Katalog Master"}<span>→</span></button></div>
  </form>;
}
