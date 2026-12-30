// Data tab - the read-only Database browser
// src\lib\data\tables.ts
//
// Server-only. Every table the browser can show is described here: its plain-language name, the
// columns to show, what can be searched and filtered, and which other tables link to it.
//
// Safety:
//   * Read-only. Nothing here changes data; changes go through the normal admin pages.
//   * Always run these inside withRls() as the signed-in admin, so the database's own security
//     rules apply. Never with the full-access `db`.
//   * Only the SQL written in this file is ever run. Search words and filter choices from the
//     address bar are passed as values, and filter choices must match the listed options.
//   * Private conversations (when they're built) don't belong here: they open only through the
//     admin reason box, which logs every opening.

import "server-only"
import { sql, type SQL } from "drizzle-orm"
import type { Transaction } from "@/db"
import { LEVEL_LABELS, LEVELS, MEMBERSHIP_LABELS, MEMBERSHIP_STATUSES, ROLE_LABELS, ROLES, STUDENT_TYPE_LABELS, STUDENT_TYPES } from "@/lib/auth/roles"
import type { ColumnKind } from "./format"

export type TableKey = "members" | "lessons" | "versions" | "videos" | "progress" | "history"

export type Column = {
  key: string
  label: string
  kind?: ColumnKind
  // Show the value as a link to a row in another table, using the id in idKey
  link?: { table: TableKey; idKey: string }
  // Only on the row's own page and in CSV files, not in the list
  detailOnly?: boolean
}

type Option = { value: string; label: string }
export type Filter = { key: string; label: string; column: string; options: Option[] }

// A link from one row to the rows of another table that belong to it
export type Related = { label: string; table: TableKey; param: string }

export type TableDef = {
  key: TableKey
  label: string
  description: string
  from: SQL // a select whose columns are named like the column keys, plus "id"
  columns: Column[]
  search: string[] // column keys the search box looks in
  filters: Filter[]
  refs: { param: string; column: string; label: string }[] // hidden filters used by Related links
  orderBy: string
  related: Related[]
  openable: boolean // whether a row has its own page
  editHref?: (row: Row) => string | null // where the row is changed (the normal admin page)
}

export type Row = Record<string, unknown> & { id: string }

const options = <T extends string>(values: readonly T[], labels: Record<T, string>): Option[] =>
  values.map((value) => ({ value, label: labels[value] }))

const levelOptions: Option[] = [...options(LEVELS, LEVEL_LABELS), { value: "none", label: "No level" }]

// "Beginner 5.2 - Title" for a lesson (l) and its title expression
const lessonLabelSql = (l: string, title: string) =>
  sql.raw(`(case when ${l}.level is null then 'Unnumbered draft'
    else initcap(${l}.level::text) || ' ' || coalesce(${l}.number::text, '?') || case when ${l}.part > 0 then '.' || ${l}.part else '' end end
    || ' - ' || coalesce(nullif(${title}, ''), 'Untitled'))`)

// The title students see, or the draft's title before it's published
const lessonTitleSql = (l: string) =>
  `coalesce((select nullif(v.title, '') from public.lesson_versions v where v.id = ${l}.published_version_id),
            (select v.title from public.lesson_versions v where v.id = ${l}.draft_version_id))`

export const TABLES: TableDef[] = [
  {
    key: "members",
    label: "Members",
    description: "Every account: account type, recommended level, membership, and when they last signed in.",
    from: sql`
      select p.id, coalesce(p.display_name, '') as name, p.email, p.role::text as role,
        coalesce(p.student_type::text, 'none') as student_type,
        coalesce(p.level::text, 'none') as level, p.membership_status::text as membership,
        p.created_at as joined, a.last_sign_in_at as last_sign_in,
        (a.email_confirmed_at is not null) as email_confirmed,
        (select count(*) from public.lesson_progress lp where lp.student_id = p.id)::int as lessons_completed,
        p.updated_at as updated
      from public.profiles p
      left join public.admin_member_activity() a on a.id = p.id
      where p.role <> 'developer'`,
    columns: [
      { key: "name", label: "Name" },
      { key: "email", label: "Email" },
      { key: "role", label: "Account", kind: "role" },
      { key: "student_type", label: "Student type", kind: "studentType" },
      { key: "level", label: "Recommended level", kind: "level" },
      { key: "membership", label: "Membership", kind: "membership" },
      { key: "lessons_completed", label: "Lessons done", kind: "number" },
      { key: "last_sign_in", label: "Last sign-in", kind: "date" },
      { key: "joined", label: "Joined", kind: "date" },
      { key: "email_confirmed", label: "Email confirmed", kind: "yesno", detailOnly: true },
      { key: "updated", label: "Last changed", kind: "date", detailOnly: true },
    ],
    search: ["name", "email"],
    filters: [
      { key: "role", label: "Account", column: "role", options: options(ROLES, ROLE_LABELS) },
      { key: "type", label: "Student type", column: "student_type", options: options(STUDENT_TYPES, STUDENT_TYPE_LABELS) },
      { key: "level", label: "Recommended level", column: "level", options: levelOptions },
      { key: "membership", label: "Membership", column: "membership", options: options(MEMBERSHIP_STATUSES, MEMBERSHIP_LABELS) },
    ],
    refs: [],
    orderBy: "joined desc",
    related: [
      { label: "Lessons completed", table: "progress", param: "member" },
      { label: "Lesson changes made", table: "history", param: "member" },
    ],
    openable: true,
    editHref: () => "/admin/users",
  },
  {
    key: "lessons",
    label: "Lessons",
    description: "Every lesson, with its level, number, status and how many students completed it.",
    from: sql`
      select l.id, coalesce(l.level::text, 'none') as level,
        case when l.number is null then '' else l.number::text || case when l.part > 0 then '.' || l.part else '' end end as lesson_number,
        coalesce(nullif(${sql.raw(lessonTitleSql("l"))}, ''), 'Untitled') as title,
        l.status::text as status,
        (l.draft_version_id is not null and l.published_version_id is not null) as unpublished_changes,
        (select count(*) from public.lesson_progress lp where lp.lesson_id = l.id)::int as completions,
        l.unpublish_note, l.published_at as first_published, l.created_at as created, l.updated_at as updated,
        l.level as level_sort, l.number as number_sort, l.part as part_sort
      from public.lessons l`,
    columns: [
      { key: "level", label: "Level", kind: "level" },
      { key: "lesson_number", label: "Number" },
      { key: "title", label: "Title" },
      { key: "status", label: "Status", kind: "status" },
      { key: "completions", label: "Completed by", kind: "number" },
      { key: "unpublished_changes", label: "Unpublished changes", kind: "yesno" },
      { key: "updated", label: "Last changed", kind: "date" },
      { key: "unpublish_note", label: "Unpublish note", detailOnly: true },
      { key: "first_published", label: "First published", kind: "date", detailOnly: true },
      { key: "created", label: "Created", kind: "date", detailOnly: true },
    ],
    search: ["title", "lesson_number"],
    filters: [
      { key: "level", label: "Level", column: "level", options: levelOptions },
      {
        key: "status",
        label: "Status",
        column: "status",
        options: ["draft", "published", "unpublished", "repository"].map((value) => ({
          value,
          label: value[0].toUpperCase() + value.slice(1),
        })),
      },
    ],
    refs: [],
    orderBy: "level_sort nulls last, number_sort nulls last, part_sort, updated desc",
    related: [
      { label: "Versions", table: "versions", param: "lesson" },
      { label: "Videos", table: "videos", param: "lesson" },
      { label: "Completed by", table: "progress", param: "lesson" },
      { label: "History", table: "history", param: "lesson" },
    ],
    openable: true,
    editHref: (row) => (row.status === "repository" ? "/admin/lessons/repository" : `/admin/lessons/${row.id}`),
  },
  {
    key: "versions",
    label: "Lesson versions",
    description: "The content of each lesson. A lesson has a published version and, while it's being edited, a draft.",
    from: sql`
      select v.id, v.lesson_id, ${lessonLabelSql("l", "v.title")} as lesson, v.title,
        case when l.published_version_id = v.id then 'published' when l.draft_version_id = v.id then 'draft' else 'older' end as which,
        v.level::text as level,
        case when v.number is null then '' else v.number::text || case when v.part > 0 then '.' || v.part else '' end end as lesson_number,
        (select count(*) from public.lesson_videos x where x.version_id = v.id)::int as videos,
        length(v.notes)::int as notes_length, (v.tab_tex is not null) as has_tab, v.description,
        v.created_at as created, v.updated_at as updated
      from public.lesson_versions v
      join public.lessons l on l.id = v.lesson_id`,
    columns: [
      { key: "lesson", label: "Lesson", link: { table: "lessons", idKey: "lesson_id" } },
      { key: "which", label: "Version", kind: "status" },
      { key: "videos", label: "Videos", kind: "number" },
      { key: "has_tab", label: "Has tab", kind: "yesno" },
      { key: "notes_length", label: "Notes (characters)", kind: "number" },
      { key: "updated", label: "Last changed", kind: "date" },
      { key: "title", label: "Title", detailOnly: true },
      { key: "level", label: "Level", kind: "level", detailOnly: true },
      { key: "lesson_number", label: "Number", detailOnly: true },
      { key: "description", label: "Description", detailOnly: true },
      { key: "created", label: "Created", kind: "date", detailOnly: true },
    ],
    search: ["lesson", "title"],
    filters: [
      {
        key: "version",
        label: "Version",
        column: "which",
        options: [
          { value: "published", label: "Published" },
          { value: "draft", label: "Draft" },
          { value: "older", label: "Older version" },
        ],
      },
    ],
    refs: [{ param: "lesson", column: "lesson_id", label: "lesson" }],
    orderBy: "updated desc",
    related: [{ label: "Videos", table: "videos", param: "version" }],
    openable: true,
    editHref: (row) => `/admin/lessons/${row.lesson_id}`,
  },
  {
    key: "videos",
    label: "Videos",
    description: "Every video slot in every lesson version, and the Mux video it holds.",
    from: sql`
      select vd.id, v.lesson_id, vd.version_id, ${lessonLabelSql("l", "v.title")} as lesson,
        case when l.published_version_id = v.id then 'published' when l.draft_version_id = v.id then 'draft' else 'older' end as which,
        vd.kind::text as kind, vd.title, vd.status::text as status, vd.duration_seconds as length,
        vd.aspect_ratio as shape, coalesce(vd.source, 'unknown') as source,
        vd.provider_asset_id as mux_video_id, vd.error_message as error, vd.cover_time_seconds as cover_time,
        vd.created_at as created, vd.updated_at as updated
      from public.lesson_videos vd
      join public.lesson_versions v on v.id = vd.version_id
      join public.lessons l on l.id = v.lesson_id`,
    columns: [
      { key: "lesson", label: "Lesson", link: { table: "lessons", idKey: "lesson_id" } },
      { key: "which", label: "Version", kind: "status" },
      { key: "kind", label: "Slot", kind: "status" },
      { key: "status", label: "Status", kind: "status" },
      { key: "length", label: "Length", kind: "duration" },
      { key: "shape", label: "Shape" },
      { key: "source", label: "Made by", kind: "status" },
      { key: "updated", label: "Last changed", kind: "date" },
      { key: "title", label: "Slot title", detailOnly: true },
      { key: "mux_video_id", label: "Mux video ID", detailOnly: true },
      { key: "cover_time", label: "Cover at", kind: "duration", detailOnly: true },
      { key: "error", label: "Error", detailOnly: true },
      { key: "created", label: "Created", kind: "date", detailOnly: true },
    ],
    search: ["lesson", "title", "mux_video_id"],
    filters: [
      {
        key: "status",
        label: "Status",
        column: "status",
        options: ["empty", "uploading", "processing", "ready", "error"].map((value) => ({
          value,
          label: { empty: "No video yet", uploading: "Uploading", processing: "Processing", ready: "Ready", error: "Failed" }[value]!,
        })),
      },
      {
        key: "made",
        label: "Made by",
        column: "source",
        options: [
          { value: "recording", label: "Recorded" },
          { value: "upload", label: "Uploaded" },
          { value: "unknown", label: "Not recorded" },
        ],
      },
      {
        key: "version",
        label: "Version",
        column: "which",
        options: [
          { value: "published", label: "Published" },
          { value: "draft", label: "Draft" },
        ],
      },
    ],
    refs: [
      { param: "lesson", column: "lesson_id", label: "lesson" },
      { param: "version", column: "version_id", label: "version" },
    ],
    orderBy: "updated desc",
    related: [],
    openable: true,
    editHref: (row) => `/admin/lessons/${row.lesson_id}`,
  },
  {
    key: "progress",
    label: "Lesson progress",
    description: "Which member completed which lesson, and when.",
    from: sql`
      select lp.student_id::text || ':' || lp.lesson_id::text as id, lp.student_id as member_id, lp.lesson_id,
        coalesce(nullif(p.display_name, ''), p.email) as member,
        ${lessonLabelSql("l", lessonTitleSql("l"))} as lesson,
        coalesce(l.level::text, 'none') as level, lp.completed_at as completed
      from public.lesson_progress lp
      join public.profiles p on p.id = lp.student_id
      join public.lessons l on l.id = lp.lesson_id`,
    columns: [
      { key: "member", label: "Member", link: { table: "members", idKey: "member_id" } },
      { key: "lesson", label: "Lesson", link: { table: "lessons", idKey: "lesson_id" } },
      { key: "level", label: "Level", kind: "level" },
      { key: "completed", label: "Completed", kind: "date" },
    ],
    search: ["member", "lesson"],
    filters: [{ key: "level", label: "Level", column: "level", options: levelOptions }],
    refs: [
      { param: "member", column: "member_id", label: "member" },
      { param: "lesson", column: "lesson_id", label: "lesson" },
    ],
    orderBy: "completed desc",
    related: [],
    openable: false,
  },
  {
    key: "history",
    label: "Lesson history",
    description: "Every publish, unpublish, replace, restore and delete, with who did it.",
    from: sql`
      select h.id, h.lesson_id, h.lesson_label as lesson, h.action::text as action, coalesce(h.note, '') as note,
        h.actor_id as member_id, coalesce(nullif(p.display_name, ''), p.email, 'Unknown') as done_by,
        h.created_at as happened
      from public.lesson_history h
      left join public.profiles p on p.id = h.actor_id`,
    columns: [
      { key: "happened", label: "When", kind: "date" },
      { key: "lesson", label: "Lesson", link: { table: "lessons", idKey: "lesson_id" } },
      { key: "action", label: "What happened", kind: "status" },
      { key: "done_by", label: "By", link: { table: "members", idKey: "member_id" } },
      { key: "note", label: "Note" },
    ],
    search: ["lesson", "note", "done_by"],
    filters: [
      {
        key: "action",
        label: "What happened",
        column: "action",
        options: ["created", "published", "unpublished", "republished", "replaced", "restored", "draft_discarded", "deleted"].map(
          (value) => ({ value, label: (value[0].toUpperCase() + value.slice(1)).replace("_", " ") }),
        ),
      },
    ],
    refs: [
      { param: "lesson", column: "lesson_id", label: "lesson" },
      { param: "member", column: "member_id", label: "member" },
    ],
    orderBy: "happened desc",
    related: [],
    openable: true,
  },
]

export function getTable(key: string): TableDef | null {
  return TABLES.find((t) => t.key === key) ?? null
}

// ---------- Reading rows ------------------------------------------------------------

export const PAGE_SIZE = 25
export const CSV_LIMIT = 50_000

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// What the address bar asks for, checked against the table's own lists
export type Query = { search: string; filters: Record<string, string>; refs: Record<string, string>; page: number }

export function readQuery(table: TableDef, params: Record<string, string | string[] | undefined>): Query {
  const one = (key: string) => {
    const value = params[key]
    return (Array.isArray(value) ? value[0] : value) ?? ""
  }
  const filters: Record<string, string> = {}
  for (const filter of table.filters) {
    const value = one(filter.key)
    if (filter.options.some((o) => o.value === value)) filters[filter.key] = value
  }
  const refs: Record<string, string> = {}
  for (const ref of table.refs) {
    const value = one(ref.param)
    if (UUID.test(value)) refs[ref.param] = value
  }
  const page = Math.max(1, Math.min(10_000, Number.parseInt(one("page"), 10) || 1))
  return { search: one("q").trim().slice(0, 100), filters, refs, page }
}

// Turns a query back into an address, e.g. for paging or the CSV link
export function queryString(query: Query, changes: Partial<{ page: number }> = {}) {
  const params = new URLSearchParams()
  if (query.search) params.set("q", query.search)
  for (const [key, value] of Object.entries(query.filters)) params.set(key, value)
  for (const [key, value] of Object.entries(query.refs)) params.set(key, value)
  const page = changes.page ?? query.page
  if (page > 1) params.set("page", String(page))
  const text = params.toString()
  return text ? `?${text}` : ""
}

function whereSql(table: TableDef, query: Query): SQL {
  const parts: SQL[] = [sql`true`]
  if (query.search && table.search.length) {
    // % and _ typed in the box are searched for as themselves
    const pattern = `%${query.search.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
    parts.push(sql`(${sql.join(table.search.map((key) => sql`${sql.identifier(key)}::text ilike ${pattern}`), sql` or `)})`)
  }
  for (const filter of table.filters) {
    const value = query.filters[filter.key]
    if (value) parts.push(sql`${sql.identifier(filter.column)}::text = ${value}`)
  }
  for (const ref of table.refs) {
    const value = query.refs[ref.param]
    if (value) parts.push(sql`${sql.identifier(ref.column)} = ${value}::uuid`)
  }
  return sql.join(parts, sql` and `)
}

export async function listRows(tx: Transaction, table: TableDef, query: Query) {
  const where = whereSql(table, query)
  const [{ count }] = await tx.execute<{ count: number }>(
    sql`select count(*)::int as count from (${table.from}) t where ${where}`,
  )
  const rows = await tx.execute<Row>(
    sql`select * from (${table.from}) t where ${where} order by ${sql.raw(table.orderBy)}
        limit ${PAGE_SIZE} offset ${(query.page - 1) * PAGE_SIZE}`,
  )
  return { rows: [...rows], total: count }
}

export async function exportRows(tx: Transaction, table: TableDef, query: Query) {
  const rows = await tx.execute<Row>(
    sql`select * from (${table.from}) t where ${whereSql(table, query)} order by ${sql.raw(table.orderBy)} limit ${CSV_LIMIT}`,
  )
  return [...rows]
}

export async function getRow(tx: Transaction, table: TableDef, id: string): Promise<Row | null> {
  if (!table.openable || !UUID.test(id)) return null
  const [row] = await tx.execute<Row>(sql`select * from (${table.from}) t where t.id = ${id}::uuid limit 1`)
  return row ?? null
}

// How many rows each table has, for the table list
export async function countAll(tx: Transaction) {
  const counts: Partial<Record<TableKey, number>> = {}
  for (const table of TABLES) {
    const [{ count }] = await tx.execute<{ count: number }>(sql`select count(*)::int as count from (${table.from}) t`)
    counts[table.key] = count
  }
  return counts as Record<TableKey, number>
}

// How many rows of another table belong to this row (for the Related links)
export async function countRelated(tx: Transaction, table: TableDef, id: string) {
  const out: { related: Related; count: number }[] = []
  for (const related of table.related) {
    const target = getTable(related.table)!
    const query: Query = { search: "", filters: {}, refs: { [related.param]: id }, page: 1 }
    const [{ count }] = await tx.execute<{ count: number }>(
      sql`select count(*)::int as count from (${target.from}) t where ${whereSql(target, query)}`,
    )
    out.push({ related, count })
  }
  return out
}
