// Enums - fixed lists of values the database accepts
// src\db\schema\enums.ts

import { pgEnum } from "drizzle-orm/pg-core"

export const appRole = pgEnum("app_role", ["admin", "instructor", "moderator", "member", "trial"])
export const skillLevel = pgEnum("skill_level", ["beginner", "intermediate", "advanced"])
export const membershipStatus = pgEnum("membership_status", ["none", "active", "expired", "cancelled"])

export type AppRole = (typeof appRole.enumValues)[number]
export type SkillLevel = (typeof skillLevel.enumValues)[number]
export type MembershipStatus = (typeof membershipStatus.enumValues)[number]
