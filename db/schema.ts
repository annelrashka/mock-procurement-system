import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const items = sqliteTable("items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  itemCode: text("item_code").notNull().unique(),
  itemName: text("item_name").notNull(),
  category: text("category").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const itemVariants = sqliteTable(
  "item_variants",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    itemId: integer("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    brand: text("brand").notNull(),
    partNumber: text("part_number").notNull().unique(),
    dimensions: text("dimensions").notNull(),
    specifications: text("specifications").notNull().default(""),
    imageUrl: text("image_url").notNull().default(""),
    unit: text("unit").notNull().default("pcs"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_variants_item_id").on(table.itemId)],
);

export const purchaseRequests = sqliteTable(
  "purchase_requests",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    requestCode: text("request_code").notNull().unique(),
    vesselName: text("vessel_name").notNull(),
    orderType: text("order_type", { enum: ["NEW", "REPEAT"] }).notNull(),
    variantId: integer("variant_id").references(() => itemVariants.id),
    newItemName: text("new_item_name"),
    contactPerson: text("contact_person"),
    contactPhone: text("contact_phone"),
    notes: text("notes").notNull().default(""),
    quantity: integer("quantity").notNull().default(1),
    neededBy: text("needed_by"),
    priority: text("priority", { enum: ["NORMAL", "URGENT"] })
      .notNull()
      .default("NORMAL"),
    status: text("status", {
      enum: ["PENDING", "COORDINATING", "APPROVED", "REJECTED"],
    })
      .notNull()
      .default("PENDING"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_requests_status_created").on(table.status, table.createdAt),
    index("idx_requests_vessel_created").on(table.vesselName, table.createdAt),
  ],
);
