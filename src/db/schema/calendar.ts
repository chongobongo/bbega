// Calendar - lessons, events, live streams and closures, and the places lessons happen
// src\db\schema\calendar.ts
//
// How the tables fit together:
//   locations        the places in-person lessons happen (studio, a student's home...)
//   calendar_series  a repeating booking: every week, either until Bill ends it or for a set
//                    number of weeks. Its weeks are stored as separate items, so each one can be
//                    moved, cancelled or marked attended on its own.
//   calendar_items   one entry on the calendar. Times are stored in UTC and shown in studio time
//                    (Pacific; see src/lib/calendar/time.ts).
//
// Security rules: admins do everything. A student reads their own lessons. Signed-in users read
// events, live streams and closures meant for them; students-only items need an active student.
// Two lessons can never overlap (an exclusion rule in migration 0013), since Bill teaches them all.

import { sql } from "drizzle-orm"
import { boolean, check, index, integer, pgPolicy, pgTable, text, timestamp, uuid, date } from "drizzle-orm/pg-core"
import { anonRole, authenticatedRole, authUid } from "drizzle-orm/supabase"
import { calendarAudience, calendarKind, calendarStatus } from "./enums"
import { profiles } from "./profiles"

const adminOnly = sql`public.is_admin()`

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}

// ---------- locations ---------------------------------------------------

export const locations = pgTable(
  "locations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    address: text("address"),
    notes: text("notes"), // parking, buzzer, directions; shown to students booked there
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  () => [
    pgPolicy("Admins manage locations", { for: "all", to: authenticatedRole, using: adminOnly, withCheck: adminOnly }),
    // A student sees a location only once they have a lesson or event there they can see.
    // (A location can be someone's home, so they aren't listed for everyone.)
    pgPolicy("Users read locations of their calendar items", {
      for: "select",
      to: authenticatedRole,
      using: sql`exists (
        select 1 from public.calendar_items i
        where i.location_id = locations.id
          and (i.student_id = ${authUid}
            or i.audience in ('public', 'members')
            or (i.audience = 'students' and public.has_full_access()))
      )`,
    }),
  ],
).enableRLS()

// ---------- calendar_series ---------------------------------------------

export const calendarSeries = pgTable(
  "calendar_series",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: calendarKind("kind").notNull(),
    title: text("title").notNull(),
    studentId: uuid("student_id").references(() => profiles.id, { onDelete: "cascade" }),
    firstDate: date("first_date").notNull(), // studio-time date of the first week
    startTime: text("start_time").notNull(), // studio time, "16:30"
    minutes: integer("minutes").notNull(),
    // How it repeats: a set number of weeks, or until Bill ends it (both null)
    weeks: integer("weeks"),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    createdBy: uuid("created_by").references(() => profiles.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (t) => [
    check("series_minutes_positive", sql`${t.minutes} > 0`),
    check("series_weeks_positive", sql`${t.weeks} is null or ${t.weeks} >= 1`),
    pgPolicy("Admins manage series", { for: "all", to: authenticatedRole, using: adminOnly, withCheck: adminOnly }),
    pgPolicy("Students read their own series", { for: "select", to: authenticatedRole, using: sql`${t.studentId} = ${authUid}` }),
  ],
).enableRLS()

// ---------- calendar_items ----------------------------------------------

export const calendarItems = pgTable(
  "calendar_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    seriesId: uuid("series_id").references(() => calendarSeries.id, { onDelete: "cascade" }),
    kind: calendarKind("kind").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    allDay: boolean("all_day").notNull().default(false),
    studentId: uuid("student_id").references(() => profiles.id, { onDelete: "cascade" }), // lessons only
    locationId: uuid("location_id").references(() => locations.id, { onDelete: "set null" }),
    meetingUrl: text("meeting_url"), // online lessons and live streams
    audience: calendarAudience("audience").notNull().default("private"),
    status: calendarStatus("status").notNull().default("scheduled"),
    note: text("note"), // Bill's note after the lesson, or why it was cancelled
    createdBy: uuid("created_by").references(() => profiles.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (t) => [
    check("items_ends_after_start", sql`${t.endsAt} > ${t.startsAt}`),
    check("items_lessons_have_student", sql`${t.kind} not in ('in_person', 'online') or ${t.studentId} is not null`),
    check("items_lessons_are_private", sql`${t.kind} not in ('in_person', 'online') or ${t.audience} = 'private'`),
    index("calendar_items_starts_idx").on(t.startsAt),
    index("calendar_items_student_idx").on(t.studentId, t.startsAt),
    index("calendar_items_series_idx").on(t.seriesId),
    pgPolicy("Admins manage calendar items", { for: "all", to: authenticatedRole, using: adminOnly, withCheck: adminOnly }),
    pgPolicy("Students read their own lessons", { for: "select", to: authenticatedRole, using: sql`${t.studentId} = ${authUid}` }),
    pgPolicy("Users read shared calendar items", {
      for: "select",
      to: authenticatedRole,
      using: sql`${t.audience} in ('public', 'members') or (${t.audience} = 'students' and public.has_full_access())`,
    }),
    pgPolicy("Visitors read public calendar items", { for: "select", to: anonRole, using: sql`${t.audience} = 'public'` }),
  ],
).enableRLS()

export type Location = typeof locations.$inferSelect
export type CalendarSeries = typeof calendarSeries.$inferSelect
export type CalendarItem = typeof calendarItems.$inferSelect
