import { env } from "cloudflare:workers";

const statements = [
  `CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_code TEXT NOT NULL UNIQUE,
    item_name TEXT NOT NULL,
    category TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS item_variants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    brand TEXT NOT NULL,
    part_number TEXT NOT NULL UNIQUE,
    dimensions TEXT NOT NULL,
    specifications TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    unit TEXT NOT NULL DEFAULT 'pcs',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS purchase_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_code TEXT NOT NULL UNIQUE,
    vessel_name TEXT NOT NULL,
    order_type TEXT NOT NULL CHECK(order_type IN ('NEW', 'REPEAT')),
    variant_id INTEGER REFERENCES item_variants(id),
    new_item_name TEXT,
    contact_person TEXT,
    contact_phone TEXT,
    notes TEXT NOT NULL DEFAULT '',
    quantity INTEGER NOT NULL DEFAULT 1,
    needed_by TEXT,
    priority TEXT NOT NULL DEFAULT 'NORMAL' CHECK(priority IN ('NORMAL', 'URGENT')),
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING', 'COORDINATING', 'APPROVED', 'REJECTED')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_variants_item_id ON item_variants(item_id)`,
  `CREATE INDEX IF NOT EXISTS idx_requests_status_created ON purchase_requests(status, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_requests_vessel_created ON purchase_requests(vessel_name, created_at)`,
];

const seedItems = [
  ["ENG-001", "Impeller Water Pump", "Engine & Propulsion"],
  ["ENG-002", "Filter Oli Mesin Induk", "Engine & Propulsion"],
  ["FUE-001", "Fuel Filter Water Separator", "Fuel System"],
] as const;

const seedVariants = [
  [1, "Jabsco", "6730-0001", "Ø 51 mm × 22 mm", "6 blades, neoprene, brass hub", "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=900&q=82", "pcs"],
  [1, "Johnson", "09-1027B", "Ø 57 mm × 31.5 mm", "12 blades, neoprene, spline drive", "https://images.unsplash.com/photo-1530124566582-a618bc2615dc?auto=format&fit=crop&w=900&q=82", "pcs"],
  [2, "Caterpillar", "1R-0716", "H 230 mm × OD 110 mm", "Advanced efficiency engine oil filter", "https://images.unsplash.com/photo-1632823471565-1ecdf5c6d7f1?auto=format&fit=crop&w=900&q=82", "pcs"],
  [3, "Racor", "R90T", "H 290 mm × OD 120 mm", "10 micron, spin-on fuel/water separator", "https://images.unsplash.com/photo-1625047509248-ec889cbff17f?auto=format&fit=crop&w=900&q=82", "pcs"],
] as const;

export async function ensureProcurementDatabase() {
  const db = env.DB;
  if (!db) throw new Error("Database binding DB belum tersedia.");

  await db.batch(statements.map((statement) => db.prepare(statement)));
  const count = await db.prepare("SELECT COUNT(*) AS total FROM items").first<{ total: number }>();

  if (Number(count?.total ?? 0) === 0) {
    await db.batch(
      seedItems.map((item) =>
        db.prepare("INSERT OR IGNORE INTO items (item_code, item_name, category) VALUES (?, ?, ?)").bind(...item),
      ),
    );
    await db.batch(
      seedVariants.map((variant) =>
        db
          .prepare(
            "INSERT OR IGNORE INTO item_variants (item_id, brand, part_number, dimensions, specifications, image_url, unit) VALUES (?, ?, ?, ?, ?, ?, ?)",
          )
          .bind(...variant),
      ),
    );
  }

  const requestCount = await db.prepare("SELECT COUNT(*) AS total FROM purchase_requests").first<{ total: number }>();
  if (Number(requestCount?.total ?? 0) === 0) {
    await db.batch([
      db.prepare(`
        INSERT OR IGNORE INTO purchase_requests
          (request_code, vessel_name, order_type, variant_id, notes, quantity, needed_by, priority, status, created_at)
        VALUES ('PR-260806-A1B2', 'KM Bahari 01', 'REPEAT', 1, 'Penggantian saat docking terjadwal.', 2, '2026-08-14', 'NORMAL', 'PENDING', '2026-08-06 08:15:00')
      `),
      db.prepare(`
        INSERT OR IGNORE INTO purchase_requests
          (request_code, vessel_name, order_type, new_item_name, contact_person, contact_phone, notes, quantity, needed_by, priority, status, created_at)
        VALUES ('PR-260805-C3D4', 'KM Samudra Jaya', 'NEW', 'Sea Water Pump Main Engine', 'Budi Santoso / KKM', '+62 812 4400 8821', 'Pompa mengalami kebocoran pada mechanical seal. Nameplate tersedia.', 1, '2026-08-10', 'URGENT', 'COORDINATING', '2026-08-05 14:30:00')
      `),
      db.prepare(`
        INSERT OR IGNORE INTO purchase_requests
          (request_code, vessel_name, order_type, variant_id, notes, quantity, needed_by, priority, status, created_at)
        VALUES ('PR-260803-E5F6', 'KM Bahari 01', 'REPEAT', 3, 'Untuk persediaan service 1.000 jam.', 4, '2026-08-18', 'NORMAL', 'APPROVED', '2026-08-03 10:00:00')
      `),
    ]);
  }

  return db;
}
