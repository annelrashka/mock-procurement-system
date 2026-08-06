import { ensureProcurementDatabase } from "../../../db/bootstrap";

type CatalogRow = {
  item_id: number;
  item_code: string;
  item_name: string;
  category: string;
  variant_id: number;
  brand: string;
  part_number: string;
  dimensions: string;
  specifications: string;
  image_url: string;
  unit: string;
};

export async function GET() {
  try {
    const db = await ensureProcurementDatabase();
    const result = await db.prepare(`
      SELECT i.id AS item_id, i.item_code, i.item_name, i.category,
        v.id AS variant_id, v.brand, v.part_number, v.dimensions,
        v.specifications, v.image_url, v.unit
      FROM items i
      JOIN item_variants v ON v.item_id = i.id
      ORDER BY i.item_name, v.brand
    `).all<CatalogRow>();

    const rows = result.results as CatalogRow[];
    const items = Array.from(
      rows.reduce((map, row) => {
        const current = map.get(row.item_id) ?? {
          id: row.item_id,
          itemCode: row.item_code,
          itemName: row.item_name,
          category: row.category,
          variants: [],
        };
        current.variants.push({
          id: row.variant_id,
          brand: row.brand,
          partNumber: row.part_number,
          dimensions: row.dimensions,
          specifications: row.specifications,
          imageUrl: row.image_url,
          unit: row.unit,
        });
        map.set(row.item_id, current);
        return map;
      }, new Map<number, { id: number; itemCode: string; itemName: string; category: string; variants: Array<Record<string, string | number>> }>()),
      ([, item]) => item,
    );

    return Response.json({ items });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Gagal memuat katalog." }, { status: 500 });
  }
}
