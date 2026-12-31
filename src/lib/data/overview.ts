// Data tab - the Overview numbers
// src\lib\data\overview.ts
//
// Server-only. Counts only, no money (costs go on the Financials page). Run inside withRls() as
// the admin. Sign-in times come from public.admin_member_activity() (migration 0007), which only
// answers admins.

import "server-only"
import { sql } from "drizzle-orm"
import type { Transaction } from "@/db"
import type { AppRole, SkillLevel, StudentType } from "@/db/schema"
import { LEVELS, ROLES, STUDENT_TYPES } from "@/lib/auth/roles"

type LessonCount = { id: string; label: string; count: number }

export type Overview = {
  content: {
    videos: number
    seconds: number
    recorded: number
    uploaded: number
    unknownSource: number
    averageLessonSeconds: number | null
    lessonsByLevel: { level: SkillLevel | "none"; published: number; draft: number; unpublished: number; repository: number }[]
    addedThisMonth: number
    lastPublishedAt: Date | null
  }
  members: {
    total: number
    byRole: Record<AppRole, number>
    byStudentType: Record<StudentType, number>
    byLevel: Record<SkillLevel | "none", number>
    activeMemberships: number
    newThisWeek: number
    newThisMonth: number
    signedInThisWeek: number
    inactive30: number
    unconfirmed: number
  }
  learning: {
    completedThisWeek: number
    completedThisMonth: number
    byLevel: { level: SkillLevel; publishedLessons: number; finishedLevel: number; students: number; most: LessonCount[]; least: LessonCount[] }[]
  }
}

const n = (value: unknown) => Number(value ?? 0)

export async function getOverview(tx: Transaction): Promise<Overview> {
  // ---------- Content ----------
  // A video counts once even when the published and draft versions share it
  const [videos] = await tx.execute<Record<string, unknown>>(sql`
    with distinct_videos as (
      select distinct on (provider_asset_id) provider_asset_id, duration_seconds, source
      from public.lesson_videos
      where status = 'ready' and provider_asset_id is not null
      order by provider_asset_id, (source is null)
    )
    select count(*) as videos, coalesce(sum(duration_seconds), 0) as seconds,
      count(*) filter (where source = 'recording') as recorded,
      count(*) filter (where source = 'upload') as uploaded,
      count(*) filter (where source is null) as unknown_source,
      (select avg(vd.duration_seconds) from public.lessons l
         join public.lesson_videos vd on vd.version_id = l.published_version_id
         where l.status = 'published' and vd.kind = 'main' and vd.status = 'ready') as average_lesson
    from distinct_videos`)

  const lessonRows = await tx.execute<{ level: string; status: string; count: number }>(sql`
    select coalesce(level::text, 'none') as level, status::text as status, count(*)::int as count
    from public.lessons group by 1, 2`)
  const lessonsByLevel = ([...LEVELS, "none"] as const).map((level) => {
    const count = (status: string) => n(lessonRows.find((r) => r.level === level && r.status === status)?.count)
    return { level, published: count("published"), draft: count("draft"), unpublished: count("unpublished"), repository: count("repository") }
  })

  const [lessonDates] = await tx.execute<{ added: number; last_published: string | null }>(sql`
    select (select count(*)::int from public.lessons where created_at >= date_trunc('month', now())) as added,
      (select max(created_at) from public.lesson_history where action in ('published', 'republished', 'replaced')) as last_published`)

  // ---------- Members ----------
  const [members] = await tx.execute<Record<string, unknown>>(sql`
    select count(*) as total,
      count(*) filter (where p.membership_status = 'active') as active_memberships,
      count(*) filter (where p.created_at >= now() - interval '7 days') as new_week,
      count(*) filter (where p.created_at >= date_trunc('month', now())) as new_month,
      count(*) filter (where a.last_sign_in_at >= now() - interval '7 days') as signed_in_week,
      count(*) filter (where p.role in ('student', 'free_member')
        and coalesce(a.last_sign_in_at, p.created_at) < now() - interval '30 days') as inactive_30,
      count(*) filter (where a.email_confirmed_at is null) as unconfirmed
    from public.profiles p
    left join public.admin_member_activity() a on a.id = p.id
    where p.role <> 'developer'`)
  const roleRows = await tx.execute<{ role: AppRole; count: number }>(
    sql`select role, count(*)::int as count from public.profiles where role <> 'developer' group by 1`,
  )
  const typeRows = await tx.execute<{ type: StudentType; count: number }>(
    sql`select student_type as type, count(*)::int as count from public.profiles
        where role = 'student' and student_type is not null group by 1`,
  )
  const levelRows = await tx.execute<{ level: string; count: number }>(
    sql`select coalesce(level::text, 'none') as level, count(*)::int as count from public.profiles
        where role in ('student', 'free_member') group by 1`,
  )

  // ---------- Learning ----------
  const [completions] = await tx.execute<{ week: number; month: number }>(sql`
    select count(*) filter (where completed_at >= now() - interval '7 days')::int as week,
      count(*) filter (where completed_at >= date_trunc('month', now()))::int as month
    from public.lesson_progress`)

  const lessonCounts = await tx.execute<{ id: string; level: SkillLevel; label: string; count: number }>(sql`
    select l.id, l.level,
      l.number::text || case when l.part > 0 then '.' || l.part else '' end || ' - ' || coalesce(nullif(v.title, ''), 'Untitled') as label,
      (select count(*) from public.lesson_progress lp where lp.lesson_id = l.id)::int as count
    from public.lessons l join public.lesson_versions v on v.id = l.published_version_id
    where l.status = 'published'`)

  // Students who completed every published lesson at their own level
  const finished = await tx.execute<{ level: SkillLevel; students: number; finished: number }>(sql`
    with totals as (
      select level, count(*) as lessons from public.lessons where status = 'published' group by level
    )
    select p.level, count(*)::int as students,
      count(*) filter (where t.lessons > 0 and (
        select count(*) from public.lesson_progress lp join public.lessons l on l.id = lp.lesson_id
        where lp.student_id = p.id and l.status = 'published' and l.level = p.level) >= t.lessons)::int as finished
    from public.profiles p
    left join totals t on t.level = p.level
    where p.role in ('student', 'free_member') and p.level is not null
    group by p.level`)

  const byLevel = LEVELS.map((level) => {
    const inLevel = lessonCounts.filter((l) => l.level === level).map(({ id, label, count }) => ({ id, label, count: n(count) }))
    const most = [...inLevel].sort((a, b) => b.count - a.count).slice(0, 3)
    const least = inLevel.length > 3 ? [...inLevel].sort((a, b) => a.count - b.count).slice(0, 3) : []
    const row = finished.find((f) => f.level === level)
    return { level, publishedLessons: inLevel.length, finishedLevel: n(row?.finished), students: n(row?.students), most, least }
  })

  return {
    content: {
      videos: n(videos.videos),
      seconds: n(videos.seconds),
      recorded: n(videos.recorded),
      uploaded: n(videos.uploaded),
      unknownSource: n(videos.unknown_source),
      averageLessonSeconds: videos.average_lesson === null ? null : Math.round(n(videos.average_lesson)),
      lessonsByLevel,
      addedThisMonth: n(lessonDates.added),
      lastPublishedAt: lessonDates.last_published ? new Date(lessonDates.last_published) : null,
    },
    members: {
      total: n(members.total),
      byRole: Object.fromEntries(ROLES.map((role) => [role, n(roleRows.find((r) => r.role === role)?.count)])) as Record<AppRole, number>,
      byStudentType: Object.fromEntries(
        STUDENT_TYPES.map((type) => [type, n(typeRows.find((r) => r.type === type)?.count)]),
      ) as Record<StudentType, number>,
      byLevel: Object.fromEntries(
        [...LEVELS, "none"].map((level) => [level, n(levelRows.find((r) => r.level === level)?.count)]),
      ) as Record<SkillLevel | "none", number>,
      activeMemberships: n(members.active_memberships),
      newThisWeek: n(members.new_week),
      newThisMonth: n(members.new_month),
      signedInThisWeek: n(members.signed_in_week),
      inactive30: n(members.inactive_30),
      unconfirmed: n(members.unconfirmed),
    },
    learning: { completedThisWeek: n(completions.week), completedThisMonth: n(completions.month), byLevel },
  }
}

// The few numbers on the admin dashboard's front page
export async function getGlance(tx: Transaction) {
  const [row] = await tx.execute<Record<string, unknown>>(sql`
    select (select count(*) from public.profiles where role <> 'developer') as members,
      (select count(*) from public.student_applications where status = 'pending') as requests,
      (select count(*) from public.lessons where status = 'published') as published,
      (select count(distinct provider_asset_id) from public.lesson_videos where status = 'ready') as videos,
      (select count(*) from public.lesson_progress where completed_at >= now() - interval '7 days') as completed_week`)
  return { members: n(row.members), requests: n(row.requests), published: n(row.published), videos: n(row.videos), completedWeek: n(row.completed_week) }
}
