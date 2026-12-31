// Student directory - Bill's list of students and each student's profile
// src\lib\admin\students.ts
//
// Server-only. Runs inside withRls as an admin, so the database's rules apply. Lists students
// (online and in-person) and Free Members; staff and developer accounts are never included.

import "server-only"
import { and, desc, eq, inArray, sql } from "drizzle-orm"
import type { Transaction } from "@/db"
import { profiles, studentApplications, type StudentApplication } from "@/db/schema"
import type { MembershipStatus, SkillLevel, StudentType } from "@/lib/auth/roles"

export type DirectoryRow = {
  id: string
  name: string
  email: string
  role: "student" | "free_member"
  studentType: StudentType | null
  level: SkillLevel | null
  membership: MembershipStatus
  nextLesson: Date | null
  lessonsAttended: number
  lessonsCompleted: number // video lessons marked complete
  pendingRequest: boolean
  lastSignIn: Date | null
}

export type DirectoryFilter = "in_person" | "online" | "free" | "all"

export async function listStudentDirectory(tx: Transaction, filter: DirectoryFilter, search: string): Promise<DirectoryRow[]> {
  const where =
    filter === "in_person"
      ? sql`p.role = 'student' and p.student_type = 'in_person'`
      : filter === "online"
        ? sql`p.role = 'student' and p.student_type is distinct from 'in_person'`
        : filter === "free"
          ? sql`p.role = 'free_member'`
          : sql`p.role in ('student', 'free_member')`
  const like = `%${search.replace(/[%_\\]/g, "\\$&")}%`

  const rows = await tx.execute<Record<string, unknown>>(sql`
    select p.id, coalesce(p.display_name, '') as name, p.email, p.role, p.student_type, p.level, p.membership_status,
      (select min(i.starts_at) from public.calendar_items i
        where i.student_id = p.id and i.status = 'scheduled' and i.starts_at > now()) as next_lesson,
      (select count(*)::int from public.calendar_items i where i.student_id = p.id and i.status = 'attended') as attended,
      (select count(*)::int from public.lesson_progress lp where lp.student_id = p.id) as completed,
      exists (select 1 from public.student_applications r where r.student_id = p.id and r.status = 'pending') as pending,
      a.last_sign_in_at
    from public.profiles p
    left join public.staff_student_activity() a on a.id = p.id
    where ${where}
      ${search ? sql`and (p.display_name ilike ${like} or p.email ilike ${like})` : sql``}
    order by lower(coalesce(nullif(p.display_name, ''), p.email))`)

  const date = (v: unknown) => (v ? new Date(v as string) : null)
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    role: r.role as DirectoryRow["role"],
    studentType: (r.student_type as StudentType | null) ?? null,
    level: (r.level as SkillLevel | null) ?? null,
    membership: r.membership_status as MembershipStatus,
    nextLesson: date(r.next_lesson),
    lessonsAttended: Number(r.attended),
    lessonsCompleted: Number(r.completed),
    pendingRequest: Boolean(r.pending),
    lastSignIn: date(r.last_sign_in_at),
  }))
}

export async function directoryCounts(tx: Transaction) {
  const [row] = await tx.execute<Record<string, unknown>>(sql`
    select count(*) filter (where role = 'student' and student_type = 'in_person')::int as in_person,
      count(*) filter (where role = 'student' and student_type is distinct from 'in_person')::int as online,
      count(*) filter (where role = 'free_member')::int as free,
      count(*)::int as all
    from public.profiles where role in ('student', 'free_member')`)
  return { in_person: Number(row.in_person), online: Number(row.online), free: Number(row.free), all: Number(row.all) }
}

export type StudentProfile = {
  id: string
  name: string | null
  email: string
  role: "student" | "free_member"
  studentType: StudentType | null
  level: SkillLevel | null
  membership: MembershipStatus
  joined: Date
  lastSignIn: Date | null
  completedByLevel: Record<string, number>
  latestRequest: StudentApplication | null
}

// One student's profile, or null if the account isn't a student or Free Member
export async function getStudentProfile(tx: Transaction, id: string): Promise<StudentProfile | null> {
  const [p] = await tx
    .select()
    .from(profiles)
    .where(and(eq(profiles.id, id), inArray(profiles.role, ["student", "free_member"])))
    .limit(1)
  if (!p) return null

  const [activity] = await tx.execute<{ last_sign_in_at: string | null }>(
    sql`select last_sign_in_at from public.staff_student_activity() where id = ${id}`,
  )
  const completed = await tx.execute<{ level: string; n: number }>(sql`
    select l.level::text as level, count(*)::int as n
    from public.lesson_progress lp join public.lessons l on l.id = lp.lesson_id
    where lp.student_id = ${id} and l.level is not null group by l.level`)
  const [latestRequest] = await tx
    .select()
    .from(studentApplications)
    .where(eq(studentApplications.studentId, id))
    .orderBy(desc(studentApplications.createdAt))
    .limit(1)

  return {
    id: p.id,
    name: p.displayName,
    email: p.email,
    role: p.role as StudentProfile["role"],
    studentType: p.studentType,
    level: p.level,
    membership: p.membershipStatus,
    joined: p.createdAt,
    lastSignIn: activity?.last_sign_in_at ? new Date(activity.last_sign_in_at) : null,
    completedByLevel: Object.fromEntries(completed.map((c) => [c.level, c.n])),
    latestRequest: latestRequest ?? null,
  }
}
