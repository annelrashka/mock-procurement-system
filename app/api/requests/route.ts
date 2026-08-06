import { ensureProcurementDatabase } from "../../../db/bootstrap";

type RequestPayload = {
  vesselName?: string;
  orderType?: "NEW" | "REPEAT";
  variantId?: number | null;
  newItemName?: string;
  contactPerson?: string;
  contactPhone?: string;
  notes?: string;
  quantity?: number;
  neededBy?: string;
  priority?: "NORMAL" | "URGENT";
};

function clean(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function GET() {
  try {
    const db = await ensureProcurementDatabase();
    const result = await db.prepare(`
      SELECT pr.*, i.item_name, i.item_code, v.brand, v.part_number, v.image_url, v.dimensions
      FROM purchase_requests pr
      LEFT JOIN item_variants v ON v.id = pr.variant_id
      LEFT JOIN items i ON i.id = v.item_id
      ORDER BY CASE pr.status WHEN 'PENDING' THEN 1 WHEN 'COORDINATING' THEN 2 ELSE 3 END,
        pr.created_at DESC
    `).all();
    return Response.json({ requests: result.results });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Gagal memuat permintaan." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as RequestPayload;
    const vesselName = clean(payload.vesselName);
    const orderType = payload.orderType;

    if (!vesselName || !orderType) {
      return Response.json({ error: "Nama kapal dan tipe pemesanan wajib diisi." }, { status: 400 });
    }
    if (orderType === "REPEAT" && !payload.variantId) {
      return Response.json({ error: "Pilih spesifikasi barang katalog." }, { status: 400 });
    }
    if (orderType === "NEW" && (!clean(payload.newItemName) || !clean(payload.contactPerson) || !clean(payload.contactPhone))) {
      return Response.json({ error: "Deskripsi barang dan kontak PIC wajib diisi." }, { status: 400 });
    }

    const db = await ensureProcurementDatabase();
    const stamp = new Date().toISOString().slice(2, 10).replaceAll("-", "");
    const requestCode = `PR-${stamp}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
    const initialStatus = orderType === "NEW" ? "COORDINATING" : "PENDING";

    const result = await db.prepare(`
      INSERT INTO purchase_requests (
        request_code, vessel_name, order_type, variant_id, new_item_name,
        contact_person, contact_phone, notes, quantity, needed_by, priority, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      RETURNING *
    `).bind(
      requestCode,
      vesselName,
      orderType,
      orderType === "REPEAT" ? payload.variantId : null,
      orderType === "NEW" ? clean(payload.newItemName) : null,
      orderType === "NEW" ? clean(payload.contactPerson) : null,
      orderType === "NEW" ? clean(payload.contactPhone) : null,
      clean(payload.notes),
      Math.max(1, Number(payload.quantity) || 1),
      clean(payload.neededBy) || null,
      payload.priority === "URGENT" ? "URGENT" : "NORMAL",
      initialStatus,
    ).first();

    return Response.json({ request: result }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Gagal mengirim permintaan." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const payload = (await request.json()) as { id?: number; status?: string };
    const allowed = ["PENDING", "COORDINATING", "APPROVED", "REJECTED"];
    if (!payload.id || !payload.status || !allowed.includes(payload.status)) {
      return Response.json({ error: "Perubahan status tidak valid." }, { status: 400 });
    }
    const db = await ensureProcurementDatabase();
    const updated = await db.prepare(`
      UPDATE purchase_requests SET status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? RETURNING *
    `).bind(payload.status, payload.id).first();
    return Response.json({ request: updated });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Gagal memperbarui status." }, { status: 500 });
  }
}
