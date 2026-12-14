import { sql } from "drizzle-orm";
import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`);

/** Comptes : administrateur (gestion) ou agent de ménage. */
export const users = sqliteTable("users", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["admin", "cleaner"] }).notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: createdAt(),
});

/** Logements gérés (Airbnb ou autres). */
export const properties = sqliteTable("properties", {
  id: id(),
  name: text("name").notNull(),
  address: text("address").notNull().default(""),
  icalUrl: text("ical_url"),
  accessInfo: text("access_info").notNull().default(""),
  notes: text("notes").notNull().default(""),
  checkinTime: text("checkin_time").notNull().default("15:00"),
  checkoutTime: text("checkout_time").notNull().default("11:00"),
  defaultCleanerId: text("default_cleaner_id").references(() => users.id, {
    onDelete: "set null",
  }),
  color: text("color").notNull().default("#0d9488"),
  lastSyncedAt: integer("last_synced_at", { mode: "timestamp" }),
  lastSyncError: text("last_sync_error"),
  createdAt: createdAt(),
});

/** Séjours des voyageurs (importés d'Airbnb ou saisis à la main). Dates au format AAAA-MM-JJ. */
export const reservations = sqliteTable(
  "reservations",
  {
    id: id(),
    propertyId: text("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    uid: text("uid").notNull(),
    label: text("label").notNull().default("Réservation"),
    startDate: text("start_date").notNull(),
    endDate: text("end_date").notNull(),
    source: text("source", { enum: ["ical", "manual"] }).notNull(),
    status: text("status", { enum: ["confirmed", "cancelled"] })
      .notNull()
      .default("confirmed"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("reservations_property_uid").on(t.propertyId, t.uid),
    index("reservations_dates").on(t.startDate, t.endDate),
  ],
);

/** Ménages à effectuer, généralement le jour du départ d'un voyageur. */
export const cleanings = sqliteTable(
  "cleanings",
  {
    id: id(),
    propertyId: text("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    reservationId: text("reservation_id").references(() => reservations.id, {
      onDelete: "set null",
    }),
    date: text("date").notNull(),
    cleanerId: text("cleaner_id").references(() => users.id, {
      onDelete: "set null",
    }),
    status: text("status", { enum: ["todo", "in_progress", "done"] })
      .notNull()
      .default("todo"),
    checkedItems: text("checked_items", { mode: "json" })
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'`),
    notes: text("notes").notNull().default(""),
    startedAt: integer("started_at", { mode: "timestamp" }),
    completedAt: integer("completed_at", { mode: "timestamp" }),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("cleanings_reservation").on(t.reservationId),
    index("cleanings_date").on(t.date),
  ],
);

/** Points de contrôle du ménage, propres à chaque logement. */
export const checklistItems = sqliteTable("checklist_items", {
  id: id(),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  position: integer("position").notNull().default(0),
});

/** Photos prises par l'agent après le ménage. */
export const photos = sqliteTable("photos", {
  id: id(),
  cleaningId: text("cleaning_id")
    .notNull()
    .references(() => cleanings.id, { onDelete: "cascade" }),
  fileName: text("file_name").notNull(),
  uploadedBy: text("uploaded_by").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: createdAt(),
});

export type User = typeof users.$inferSelect;
export type Property = typeof properties.$inferSelect;
export type Reservation = typeof reservations.$inferSelect;
export type Cleaning = typeof cleanings.$inferSelect;
export type ChecklistItem = typeof checklistItems.$inferSelect;
export type Photo = typeof photos.$inferSelect;
