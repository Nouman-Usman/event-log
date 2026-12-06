// Mirrors supabase/migrations/*.sql. The SQL files stay the source of truth for the database
// (RLS policies, triggers and functions can't be expressed here); keep this file in step when a table changes.
// Property names match column names (snake_case) so form/DB code needs no mapping layer.
import { boolean, integer, pgEnum, pgTable, text, time, timestamp, uuid } from "drizzle-orm/pg-core";

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const eventStatus = pgEnum("event_status", ["draft", "published", "completed"]);
export const attendance = pgEnum("attendance", ["yes", "no", "maybe"]);

export const events = pgTable("events", {
  id: uuid("id").primaryKey().defaultRandom(),
  host_id: uuid("host_id").notNull(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  cover_image_url: text("cover_image_url"),
  theme: text("theme").notNull().default("classic"),
  status: eventStatus("status").notNull().default("draft"),
  starts_at: ts("starts_at").notNull(),
  ends_at: ts("ends_at").notNull(),
  timezone: text("timezone").notNull(),
  venue_name: text("venue_name").notNull().default(""),
  venue_address: text("venue_address").notNull().default(""),
  maps_url: text("maps_url"),
  venue_image_url: text("venue_image_url"),
  parking_info: text("parking_info").notNull().default(""),
  accessibility_info: text("accessibility_info").notNull().default(""),
  rsvp_deadline: ts("rsvp_deadline"),
  rsvps_closed: boolean("rsvps_closed").notNull().default(false),
  max_party_size: integer("max_party_size").notNull().default(4),
  invited_count: integer("invited_count"),
  contact_name: text("contact_name").notNull().default(""),
  contact_email: text("contact_email").notNull().default(""),
  contact_phone: text("contact_phone").notNull().default(""),
  created_at: ts("created_at").notNull().defaultNow(),
  updated_at: ts("updated_at").notNull().defaultNow(),
});

export const eventSchedules = pgTable("event_schedules", {
  id: uuid("id").primaryKey().defaultRandom(),
  event_id: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  start_time: time("start_time").notNull(),
  position: integer("position").notNull().default(0),
});

export const eventRsvps = pgTable("event_rsvps", {
  id: uuid("id").primaryKey().defaultRandom(),
  event_id: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
  full_name: text("full_name").notNull(),
  email: text("email").notNull(), // citext in the database: case-insensitive uniqueness per event
  phone: text("phone"),
  attendance: attendance("attendance").notNull(),
  party_size: integer("party_size").notNull().default(1),
  dietary: text("dietary").array().notNull().default([]),
  dietary_other: text("dietary_other"),
  notes: text("notes"),
  edit_token: uuid("edit_token").notNull().defaultRandom(),
  created_at: ts("created_at").notNull().defaultNow(),
  updated_at: ts("updated_at").notNull().defaultNow(),
});

export const rsvpGuests = pgTable("rsvp_guests", {
  id: uuid("id").primaryKey().defaultRandom(),
  rsvp_id: uuid("rsvp_id").notNull().references(() => eventRsvps.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
});

export type Event = typeof events.$inferSelect;
