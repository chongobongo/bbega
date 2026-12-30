// Profiles - one row per account: role, student type, recommended level and membership status
// src\db\schema\profiles.ts
//
// Rows are created automatically when someone signs up (trigger in migration 0002)
// and deleted automatically when their Supabase Auth account is deleted.
//
// Security rules (row-level security):
//   * users read their own profile; staff (admin, instructor, moderator) read all
//   * users update their own profile, admins update any profile
//   * a trigger (migrations 0002 and 0009) stops anyone but an admin changing role, student
//     type, level, membership status or email - even on their own row
//   * signed-out visitors can't read the table at all

import { sql } from "drizzle-orm"
import { pgPolicy, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core"
import { authenticatedRole, authUid, authUsers } from "drizzle-orm/supabase"
import { appRole, membershipStatus, skillLevel, studentType } from "./enums"

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id")
      .primaryKey()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    displayName: text("display_name"),
    role: appRole("role").notNull().default("free_member"),
    studentType: studentType("student_type"), // online or in_person; set when someone becomes a student
    level: skillLevel("level"), // the recommended level (placement test or Bill); it doesn't lock anything
    membershipStatus: membershipStatus("membership_status").notNull().default("none"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    pgPolicy("Users can read their own profile", {
      for: "select",
      to: authenticatedRole,
      using: sql`${table.id} = ${authUid}`,
    }),
    pgPolicy("Staff can read all profiles", {
      for: "select",
      to: authenticatedRole,
      using: sql`public.is_staff()`,
    }),
    pgPolicy("Users can update their own profile", {
      for: "update",
      to: authenticatedRole,
      using: sql`${table.id} = ${authUid}`,
      withCheck: sql`${table.id} = ${authUid}`,
    }),
    pgPolicy("Admins can update any profile", {
      for: "update",
      to: authenticatedRole,
      using: sql`public.is_admin()`,
      withCheck: sql`public.is_admin()`,
    }),
  ],
).enableRLS()

export type Profile = typeof profiles.$inferSelect
