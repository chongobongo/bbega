// My Students - every student with their level, progress and last sign-in, for staff dashboards
// src\lib\staff\students.ts
//
// Server-only. Run inside withRls() as the signed-in staff member: the database's own rules let
// staff read profiles and progress, and staff_student_activity() (migration 0008) hands staff
// the last sign-in time and nothing else from Supabase's account records.

import "server-only"
import { sql } from "drizzle-orm"
import type { Transaction } from "@/db"
import type { MembershipStatus, SkillLevel, StudentType } from "@/db/schema"

export type StudentRow = {
  id: string
  name: string
  email: string
  role: "student" | "free_member"
  studentType: StudentType | null
  level: SkillLevel | null // recommended level
  membership: MembershipStatus
  done: number // lessons completed at their recommended level
  total: number // published lessons at their recommended level
  lastSignIn: Date | null
  joined: Date
}

export async function listStudents(tx: Transaction): Promise<StudentRow[]> {
  const rows = await tx.execute<Record<string, unknown>>(sql`
    with totals as (
      select level, count(*)::int as lessons from public.lessons where status = 'published' group by level
    )
    select p.id, coalesce(p.display_name, '') as name, p.email, p.role, p.student_type, p.level, p.membership_status,
      (select count(*)::int from public.lesson_progress lp join public.lessons l on l.id = lp.lesson_id
        where lp.student_id = p.id and l.status = 'published' and l.level = p.level) as done,
      coalesce(t.lessons, 0) as total, a.last_sign_in_at, p.created_at
    from public.profiles p
    left join totals t on t.level = p.level
    left join public.staff_student_activity() a on a.id = p.id
    where p.role in ('student', 'free_member')
    order by p.level nulls last, lower(coalesce(nullif(p.display_name, ''), p.email))`)

  const date = (value: unknown) => (value ? new Date(value as string) : null)
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    role: r.role as StudentRow["role"],
    studentType: (r.student_type as StudentType | null) ?? null,
    level: (r.level as SkillLevel | null) ?? null,
    membership: r.membership_status as MembershipStatus,
    done: Number(r.done),
    total: Number(r.total),
    lastSignIn: date(r.last_sign_in_at),
    joined: date(r.created_at)!,
  }))
}
