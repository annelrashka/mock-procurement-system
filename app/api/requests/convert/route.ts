import { ensureProcurementDatabase } from "../../../../db/bootstrap";

type ConversionPayload = {
  requestId?: number;
  category?: string;
  brand?: string;
  partNumber?: string;
  dimensions?: string;
  specifications?: string;
  imageUrl?: string;
};

function clean(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as ConversionPayload;
    const category = clean(payload.category);
    const brand = clean(payload.brand);
    const partNumber = clean(payload.partNumber).toUpperCase();
    const dimensions = clean(payload.dimensions);
    const specifications = clean(payload.specifications);
    const imageUrl = clean(payload.imageUrl);

    if (!payload.requestId || !category || !brand || !partNumber || !dimensions) {
      return Response.json(
        { error: "Kategori, merk, part number, dan dimensi wajib diisi." },
        { status: 400 },
      );
    }

    const db = await ensureProcurementDatabase();
    const source = await db
      .prepare("SELECT id, new_item_name, order_type, status FROM purchase_requests WHERE id = ?")
      .bind(payload.requestId)
      .first<{ id: number; new_item_name: string | null; order_type: string; status: string }>();

    if (!source || source.order_type !== "NEW" || source.status !== "COORDINATING" || !source.new_item_name) {
      return Response.json({ error: "Permintaan ini tidak lagi menunggu koordinasi." }, { status: 409 });
    }

    const duplicate = await db
      .prepare("SELECT id FROM item_variants WHERE UPPER(part_number) = ?")
      .bind(partNumber)
      .first<{ id: number }>();
    if (duplicate) {
      return Response.json({ error: "Part number sudah ada di Katalog Master." }, { status: 409 });
    }

    let item = await db
      .prepare("SELECT id FROM items WHERE LOWER(item_name) = LOWER(?) LIMIT 1")
      .bind(source.new_item_name)
      .first<{ id: number }>();

    if (!item) {
      const itemCode = `ITM-${new Date().toISOString().slice(2, 10).replaceAll("-", "")}-${crypto.randomUUID().slice(0, 3).toUpperCase()}`;
      item = await db
        .prepare("INSERT INTO items (item_code, item_name, category) VALUES (?, ?, ?) RETURNING id")
        .bind(itemCode, source.new_item_name, category)
        .first<{ id: number }>();
    }

    if (!item) throw new Error("Master item gagal dibuat.");

    const fallbackImage = "https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=900&q=82";
    const variant = await db
      .prepare(`
        INSERT INTO item_variants
          (item_id, brand, part_number, dimensions, specifications, image_url, unit)
        VALUES (?, ?, ?, ?, ?, ?, 'pcs')
        RETURNING id
      `)
      .bind(item.id, brand, partNumber, dimensions, specifications, imageUrl || fallbackImage)
      .first<{ id: number }>();

    if (!variant) throw new Error("Spesifikasi part gagal disimpan.");

    const updated = await db
      .prepare(`
        UPDATE purchase_requests
        SET order_type = 'REPEAT', variant_id = ?, status = 'PENDING', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        RETURNING *
      `)
      .bind(variant.id, source.id)
      .first();

    return Response.json({ request: updated, variantId: variant.id }, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Gagal menyimpan hasil koordinasi." },
      { status: 500 },
    );
  }
}
