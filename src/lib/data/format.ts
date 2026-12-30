// Data tab formatting - turns database values into plain words, for the page and for CSV files
// src\lib\data\format.ts
//
// Shared by the server and the browser. Times are shown in the academy's own time zone, so they
// read the same for Bill whatever server the site runs on.

import { LEVEL_LABELS, MEMBERSHIP_LABELS, ROLE_LABELS, STUDENT_TYPE_LABELS } from "@/lib/auth/roles"
import { formatDuration } from "@/lib/video/types"

export const ACADEMY_TIME_ZONE = "America/Los_Angeles"

export type ColumnKind = "text" | "number" | "date" | "duration" | "role" | "studentType" | "level" | "membership" | "status" | "yesno"

const dateFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: ACADEMY_TIME_ZONE,
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
})

const csvDateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: ACADEMY_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
})

export function formatDateTime(value: unknown) {
  const date = value instanceof Date ? value : typeof value === "string" ? new Date(value) : null
  return date && !Number.isNaN(date.getTime()) ? dateFormat.format(date) : ""
}

// Spreadsheets sort "2026-12-27 14:30" correctly
function csvDate(value: unknown) {
  const date = value instanceof Date ? value : typeof value === "string" ? new Date(value) : null
  return date && !Number.isNaN(date.getTime()) ? csvDateFormat.format(date).replace(",", "") : ""
}

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  published: "Published",
  unpublished: "Unpublished",
  repository: "Repository",
  empty: "No video yet",
  uploading: "Uploading",
  processing: "Processing",
  ready: "Ready",
  error: "Failed",
  older: "Older version",
  main: "Main",
  extra: "Extra",
  recording: "Recorded",
  upload: "Uploaded",
  unknown: "Not recorded",
  created: "Created",
  republished: "Republished",
  replaced: "Replaced",
  restored: "Restored",
  draft_discarded: "Draft discarded",
  deleted: "Deleted",
}

export function statusLabel(value: string) {
  return STATUS_LABELS[value] ?? value
}

// One value as words, for the page (csv = false) or a spreadsheet (csv = true)
export function formatValue(value: unknown, kind: ColumnKind = "text", csv = false): string {
  if (value === null || value === undefined || value === "") return ""
  switch (kind) {
    case "date":
      return csv ? csvDate(value) : formatDateTime(value)
    case "duration":
      return formatDuration(Number(value))
    case "number":
      return String(value)
    case "role":
      return ROLE_LABELS[value as keyof typeof ROLE_LABELS] ?? String(value)
    case "studentType":
      return STUDENT_TYPE_LABELS[value as keyof typeof STUDENT_TYPE_LABELS] ?? "-"
    case "level":
      return LEVEL_LABELS[value as keyof typeof LEVEL_LABELS] ?? String(value)
    case "membership":
      return MEMBERSHIP_LABELS[value as keyof typeof MEMBERSHIP_LABELS] ?? String(value)
    case "status":
      return statusLabel(String(value))
    case "yesno":
      return value === true || value === "true" ? "Yes" : "No"
    default:
      return String(value)
  }
}

export function formatCount(value: number) {
  return new Intl.NumberFormat("en-US").format(value)
}

export function formatHours(seconds: number) {
  if (seconds <= 0) return "0 min"
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.round((seconds % 3600) / 60)
  if (hours === 0) return `${minutes} min`
  return minutes ? `${hours} h ${minutes} min` : `${hours} h`
}
